/**
 * AgriManagerX — admin-sync-health-alert Edge Function
 *
 * Scheduled daily via pg_cron. Checks sync_health for any account currently
 * flagged with problem_count > 0 and, if any exist, emails the admin a
 * summary — so a stuck sync is noticed automatically instead of only when
 * someone happens to open /admin/users (the manual check this app has relied
 * on all along; see docs/audits/operational-readiness.md §4).
 *
 * Deliberately simple: no per-row dedup/suppression. At the data volumes
 * this app has seen so far (0-2 problem rows at a time, rarely), a daily
 * "here's what's still stuck" digest is more useful than engineering a
 * quieter dedup scheme prematurely — revisit if this gets noisy.
 *
 * Required secrets: RESEND_API_KEY (auto: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { isServiceRoleCaller } from '../_shared/auth.ts'
import { renderEmailShell, renderEmailText, escapeHtml } from '../_shared/email-shell.ts'
import { sendEmail } from '../_shared/resend.ts'
import { APP_URL } from '../_shared/templates.ts'

const ADMIN_EMAIL = 'olamide.eyinla@gmail.com'

function adminClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )
}

Deno.serve(async (req: Request) => {
  if (!isServiceRoleCaller(req)) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    const db = adminClient()
    const { data: rows, error } = await db
      .from('sync_health')
      .select('user_id, full_name, organization_id, pending_count, problem_count, last_problem_table, last_problem_reason, last_sync_at')
      .gt('problem_count', 0)
      .order('pending_count', { ascending: false })

    if (error) throw error

    if (!rows || rows.length === 0) {
      return new Response(JSON.stringify({ sent: false, problemCount: 0 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Resolve emails separately — sync_health only stores user_id/full_name,
    // and auth.users isn't joinable via the regular client.
    const userIds = rows.map((r) => r.user_id)
    const { data: usersPage } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 })
    const emailById = new Map((usersPage?.users ?? []).map((u) => [u.id, u.email ?? '(no email)']))

    const rowsHtml = rows.map((r) => `
      <tr>
        <td style="padding:6px 10px;border-bottom:1px solid #eee">${escapeHtml(emailById.get(r.user_id) ?? r.user_id)}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee">${escapeHtml(r.full_name ?? '')}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee">${escapeHtml(r.last_problem_table ?? '')}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee">${escapeHtml(r.last_problem_reason ?? '')}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">${r.pending_count ?? 0}</td>
      </tr>`).join('')

    const bodyHtml = `
      <p>${rows.length} account${rows.length === 1 ? ' has' : 's have'} a flagged sync problem right now.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="background:#f5f5f5;text-align:left">
            <th style="padding:6px 10px">Email</th>
            <th style="padding:6px 10px">Name</th>
            <th style="padding:6px 10px">Table</th>
            <th style="padding:6px 10px">Reason</th>
            <th style="padding:6px 10px;text-align:right">Pending</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `
    const heading = `Sync health: ${rows.length} account${rows.length === 1 ? '' : 's'} need attention`
    const html = renderEmailShell({
      heading,
      bodyHtml,
      ctaText: 'Open Sync Health',
      ctaUrl: `${APP_URL}/admin/users`,
      appUrl: APP_URL,
    })
    const text = renderEmailText({ heading, bodyHtml, ctaText: 'Open Sync Health', ctaUrl: `${APP_URL}/admin/users` })

    await sendEmail({ to: ADMIN_EMAIL, subject: heading, html, text })

    return new Response(JSON.stringify({ sent: true, problemCount: rows.length }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('admin-sync-health-alert error:', err)
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})

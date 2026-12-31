/**
 * AgriManagerX — send-welcome-email Edge Function
 *
 * Fires right after signup (client-side, best-effort — see auth-store.signUp).
 * Deliberately NOT gated like send-notice (admin/service-role only): any
 * authenticated user can call this, but only ever for THEMSELVES, and only
 * once — it reads the caller's own uid out of their JWT, looks up their own
 * app_users row, and no-ops if welcomed_at is already set. Worst-case abuse is
 * a user re-triggering their own welcome email, which is harmless.
 *
 * Required secrets: RESEND_API_KEY, SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * (the latter two are auto-injected by Supabase for every Edge Function).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { renderEmailShell, renderEmailText } from '../_shared/email-shell.ts'
import { sendEmail } from '../_shared/resend.ts'
import { APP_URL, TEMPLATES } from '../_shared/templates.ts'
import { withCors } from '../_shared/cors.ts'
import { getRequestId } from '../_shared/request-id.ts'

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json)
  } catch {
    return null
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, withCors())
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST only' }), withCors({ status: 405 }))
  }

  const requestId = getRequestId(req)
  const auth = req.headers.get('Authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  const claims = decodeJwtPayload(token)
  const uid = claims?.sub as string | undefined
  if (!uid) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), withCors({ status: 401 }))
  }

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } },
    )

    const { data: appUser, error: fetchErr } = await admin
      .from('app_users')
      .select('email, full_name, welcomed_at')
      .eq('id', uid)
      .single()

    if (fetchErr || !appUser) {
      return new Response(JSON.stringify({ error: 'User not found' }), withCors({ status: 404 }))
    }
    if (appUser.welcomed_at) {
      return new Response(JSON.stringify({ sent: false, reason: 'already welcomed' }), withCors({ status: 200 }))
    }
    if (!appUser.email) {
      return new Response(JSON.stringify({ sent: false, reason: 'no email on file' }), withCors({ status: 200 }))
    }

    const content = TEMPLATES.welcome({ name: appUser.full_name ?? 'there' })
    const html = renderEmailShell({ ...content, appUrl: APP_URL })
    const text = renderEmailText(content)
    await sendEmail({ to: appUser.email, subject: content.subject, html, text })

    await admin.from('app_users').update({ welcomed_at: new Date().toISOString() }).eq('id', uid)
    console.log(`[send-welcome-email:${requestId}] sent to user ${uid}`)

    return new Response(JSON.stringify({ sent: true }), withCors({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
  } catch (err) {
    console.error(`[send-welcome-email:${requestId}] error:`, err)
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), withCors({
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    }))
  }
})

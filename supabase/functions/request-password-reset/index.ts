/**
 * AgriManagerX — request-password-reset Edge Function
 *
 * Replaces supabase.auth.resetPasswordForEmail() in ForgotPasswordPage.tsx.
 * That call sends Supabase's own generic, unbranded "Supabase Auth" email
 * with a bare link - not AgriManagerX-branded at all. This function instead
 * generates the same recovery link server-side (admin.generateLink, which
 * does NOT auto-send anything) and emails it through our own branded Resend
 * template, same as welcome/sync-fixed notices.
 *
 * Public/unauthenticated by design (a locked-out user has no session) - rate
 * limited per-email via password_reset_throttle (migration 053) since
 * admin.generateLink bypasses Supabase's own /recover rate limiter. Always
 * returns a generic success response regardless of whether the email exists
 * or was throttled, so this can't be used to enumerate registered accounts.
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

const THROTTLE_SECONDS = 60
const GENERIC_OK = { ok: true, message: 'If that email is registered, a reset link has been sent.' }

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, withCors())
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST only' }), withCors({ status: 405 }))
  }

  const requestId = getRequestId(req)

  let body: { email?: string }
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), withCors({ status: 400 }))
  }
  const email = body.email?.trim().toLowerCase()
  if (!email) {
    return new Response(JSON.stringify({ error: '"email" is required' }), withCors({ status: 400 }))
  }

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } },
    )

    // Throttle check — generic success either way, never reveals timing/existence.
    const { data: throttleRow } = await admin
      .from('password_reset_throttle')
      .select('last_requested_at')
      .eq('email', email)
      .maybeSingle()

    if (throttleRow) {
      const elapsedMs = Date.now() - new Date(throttleRow.last_requested_at).getTime()
      if (elapsedMs < THROTTLE_SECONDS * 1000) {
        console.log(`[request-password-reset:${requestId}] throttled`)
        return new Response(JSON.stringify(GENERIC_OK), withCors({ status: 200 }))
      }
    }
    await admin.from('password_reset_throttle').upsert({ email, last_requested_at: new Date().toISOString() })

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: { redirectTo: `${APP_URL}/auth/reset-password` },
    })

    // Unknown email, disabled account, etc. - still report generic success so
    // this endpoint can't be used to check which emails are registered.
    if (linkErr || !linkData?.properties?.action_link) {
      console.log(`[request-password-reset:${requestId}] no link generated (unknown email or disabled account)`)
      return new Response(JSON.stringify(GENERIC_OK), withCors({ status: 200 }))
    }

    const content = TEMPLATES['password-reset']({ email, resetLink: linkData.properties.action_link })
    const html = renderEmailShell({ ...content, appUrl: APP_URL })
    const text = renderEmailText(content)
    await sendEmail({ to: email, subject: content.subject, html, text })
    console.log(`[request-password-reset:${requestId}] sent`)

    return new Response(JSON.stringify(GENERIC_OK), withCors({ status: 200, headers: { 'Content-Type': 'application/json' } }))
  } catch (err) {
    console.error(`[request-password-reset:${requestId}] error:`, err)
    // Even on unexpected errors, don't leak detail to an unauthenticated caller.
    return new Response(JSON.stringify(GENERIC_OK), withCors({ status: 200 }))
  }
})

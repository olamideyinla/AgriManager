/**
 * AgriManagerX — send-notice Edge Function
 *
 * Generic transactional-email sender: either a named template (growing set of
 * triggered notices — "your sync issue is fixed", future welcome/re-engagement
 * mail, etc.) or a one-off custom heading/body, always through the shared
 * branded shell.
 *
 * Supabase's platform-level JWT check only verifies the token is VALID, not who
 * it belongs to — any logged-in user's access token would otherwise pass. This
 * function additionally requires the caller to be the service-role key or the
 * hardcoded admin account (same email used by src/shared/components/ProtectedRoute's
 * AdminRoute), so a regular user can't call this to send arbitrary mail.
 *
 * Required secret: RESEND_API_KEY
 */

import { renderEmailShell, renderEmailText } from '../_shared/email-shell.ts'
import { sendEmail } from '../_shared/resend.ts'
import { APP_URL, TEMPLATES, type TemplateName, type TemplateResult } from '../_shared/templates.ts'
import { withCors } from '../_shared/cors.ts'
import { getRequestId } from '../_shared/request-id.ts'

const ADMIN_EMAIL = 'olamide.eyinla@gmail.com'

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json)
  } catch {
    return null
  }
}

function isAuthorizedCaller(req: Request): boolean {
  const auth = req.headers.get('Authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  const claims = decodeJwtPayload(token)
  if (!claims) return false
  if (claims.role === 'service_role') return true
  return claims.email === ADMIN_EMAIL
}

interface NoticeRequest {
  to: string | string[]
  template?: TemplateName
  vars?: Record<string, string>
  // Custom (no template): supply these directly instead.
  subject?: string
  heading?: string
  subheading?: string
  bodyHtml?: string
  ctaText?: string
  ctaUrl?: string
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, withCors())
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST only' }), withCors({ status: 405 }))
  }

  const requestId = getRequestId(req)

  if (!isAuthorizedCaller(req)) {
    console.warn(`[send-notice:${requestId}] forbidden caller`)
    return new Response(JSON.stringify({ error: 'Forbidden' }), withCors({ status: 403 }))
  }

  let body: NoticeRequest
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), withCors({ status: 400 }))
  }

  if (!body.to) {
    return new Response(JSON.stringify({ error: '"to" is required' }), withCors({ status: 400 }))
  }

  const content: TemplateResult | null = body.template
    ? TEMPLATES[body.template]?.(body.vars ?? {}) ?? null
    : (body.subject && body.heading && body.bodyHtml)
      ? { subject: body.subject, heading: body.heading, subheading: body.subheading, bodyHtml: body.bodyHtml, ctaText: body.ctaText, ctaUrl: body.ctaUrl }
      : null

  if (!content) {
    return new Response(
      JSON.stringify({ error: 'Provide a known "template", or "subject"+"heading"+"bodyHtml" for a custom notice' }),
      withCors({ status: 400 }),
    )
  }

  try {
    const html = renderEmailShell({
      heading: content.heading,
      subheading: content.subheading,
      bodyHtml: content.bodyHtml,
      ctaText: content.ctaText,
      ctaUrl: content.ctaUrl,
      appUrl: APP_URL,
    })
    const text = renderEmailText(content)

    await sendEmail({ to: body.to, subject: content.subject, html, text })
    console.log(`[send-notice:${requestId}] sent to ${Array.isArray(body.to) ? body.to.length + ' recipients' : body.to}`)

    return new Response(JSON.stringify({ sent: true }), withCors({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
  } catch (err) {
    console.error(`[send-notice:${requestId}] error:`, err)
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), withCors({
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    }))
  }
})

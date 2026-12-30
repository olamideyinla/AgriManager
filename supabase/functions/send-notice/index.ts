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

const APP_URL = 'https://www.agrimanagerx.com'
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

type TemplateName = 'sync-fixed' | 'login-to-resync'

interface TemplateResult {
  subject: string
  subheading?: string
  heading: string
  bodyHtml: string
  ctaText?: string
  ctaUrl?: string
}

const TEMPLATES: Record<TemplateName, (vars: Record<string, string>) => TemplateResult> = {
  'sync-fixed': (vars) => ({
    subject: 'Fixed — your stuck record can now sync',
    heading: `Hi ${vars.name ?? 'there'},`,
    bodyHtml: `
      <p>We found and fixed a bug that was blocking a record from saving to the server in your account. It wasn't anything you did wrong.</p>
      <p>To finish syncing it: open the app, go to <strong>Sync Status</strong>, and tap <strong>Retry</strong> next to the record listed under "Needs attention." It should sync right away.</p>
      <p>Sorry for the inconvenience — reply to this email if you still see an error after retrying.</p>
    `,
    ctaText: 'Open Sync Status',
    ctaUrl: `${APP_URL}/sync`,
  }),
  'login-to-resync': (vars) => ({
    subject: 'Fixed — just open the app to finish syncing your records',
    heading: `Hi ${vars.name ?? 'there'},`,
    bodyHtml: `
      <p>We found and fixed a bug that was blocking some of your older records from saving to the server. It wasn't anything you did wrong, and there's nothing you need to set up.</p>
      <p>Just open the AgriManagerX app and make sure you're logged in — it will pick up and sync those records automatically in the background the next time it connects.</p>
      <p>Reply to this email if anything still looks stuck after that.</p>
    `,
    ctaText: 'Open AgriManagerX',
    ctaUrl: APP_URL,
  }),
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
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST only' }), { status: 405 })
  }

  if (!isAuthorizedCaller(req)) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })
  }

  let body: NoticeRequest
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400 })
  }

  if (!body.to) {
    return new Response(JSON.stringify({ error: '"to" is required' }), { status: 400 })
  }

  const content: TemplateResult | null = body.template
    ? TEMPLATES[body.template]?.(body.vars ?? {}) ?? null
    : (body.subject && body.heading && body.bodyHtml)
      ? { subject: body.subject, heading: body.heading, subheading: body.subheading, bodyHtml: body.bodyHtml, ctaText: body.ctaText, ctaUrl: body.ctaUrl }
      : null

  if (!content) {
    return new Response(
      JSON.stringify({ error: 'Provide a known "template", or "subject"+"heading"+"bodyHtml" for a custom notice' }),
      { status: 400 },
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

    return new Response(JSON.stringify({ sent: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('send-notice error:', err)
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})

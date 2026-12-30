/**
 * AgriManagerX — shared branded email shell.
 *
 * One consistent header/footer/CTA chrome for every transactional email
 * (support notices, future welcome/re-engagement mail, etc.), so new email
 * types are just a heading + body HTML, not a new HTML document from scratch.
 * Extracted from weekly-report's layout, which keeps its own richer KPI-grid
 * template for now rather than forcing it through this simpler shell.
 */

const BRAND_GREEN = '#2D6A4F'

/**
 * Escapes a plain-text value for safe interpolation into HTML. Use this for
 * any user-supplied data (name, email, etc.) inserted into a template's
 * heading/bodyHtml — NOT for bodyHtml itself, which is deliberately real,
 * developer-authored markup (<p>, <strong>, etc.) and would be mangled by
 * escaping. See docs/audits/security-audit.md §2 (XSS finding) — every
 * current use is self-targeted (a user's own name in their own email), but
 * this closes the gap for any future template that shows one user's data to
 * a different recipient (e.g. a team-invite email naming the inviter).
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface EmailShellOptions {
  previewText?: string
  heading: string
  subheading?: string
  bodyHtml: string
  ctaText?: string
  ctaUrl?: string
  footerNote?: string
  appUrl?: string
}

export function renderEmailShell(opts: EmailShellOptions): string {
  const appUrl = opts.appUrl ?? 'https://www.agrimanagerx.com'
  const footerNote = opts.footerNote ?? 'AgriManagerX — farm management, made simple.'

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,sans-serif">
${opts.previewText ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${opts.previewText}</div>` : ''}
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:24px 0">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden">

  <!-- Header -->
  <tr><td style="background:${BRAND_GREEN};padding:24px 32px">
    <h1 style="color:#fff;margin:0;font-size:22px">🌾 AgriManagerX</h1>
    ${opts.subheading ? `<p style="color:rgba(255,255,255,0.8);margin:4px 0 0">${opts.subheading}</p>` : ''}
  </td></tr>

  <!-- Body -->
  <tr><td style="padding:24px 32px">
    <h2 style="margin:0 0 12px;color:#222;font-size:18px">${opts.heading}</h2>
    <div style="color:#444;font-size:14px;line-height:1.6">${opts.bodyHtml}</div>
  </td></tr>

  <!-- CTA -->
  ${opts.ctaText && opts.ctaUrl ? `
  <tr><td style="padding:0 32px 32px;text-align:center">
    <a href="${opts.ctaUrl}"
       style="display:inline-block;background:${BRAND_GREEN};color:#fff;text-decoration:none;padding:12px 32px;border-radius:6px;font-weight:bold;font-size:14px">
      ${opts.ctaText} →
    </a>
  </td></tr>` : ''}

  <!-- Footer -->
  <tr><td style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #eee;text-align:center">
    <p style="margin:0;font-size:11px;color:#999">
      ${footerNote}<br>
      <a href="${appUrl}" style="color:#999">${appUrl.replace(/^https?:\/\//, '')}</a>
    </p>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`
}

/** Plain-text fallback: strip tags crudely — good enough for simple notice bodies. */
export function renderEmailText(opts: Pick<EmailShellOptions, 'heading' | 'bodyHtml' | 'ctaText' | 'ctaUrl'>): string {
  const plain = opts.bodyHtml.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim()
  const lines = [opts.heading, '', plain]
  if (opts.ctaText && opts.ctaUrl) lines.push('', `${opts.ctaText}: ${opts.ctaUrl}`)
  return lines.join('\n')
}

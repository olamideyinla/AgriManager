/** AgriManagerX — shared Resend sender, used by weekly-report and send-notice. */

export interface SendEmailOptions {
  to: string | string[]
  subject: string
  html: string
  text: string
  from?: string
}

export async function sendEmail(opts: SendEmailOptions): Promise<void> {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) throw new Error('RESEND_API_KEY not set')

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: opts.from ?? 'AgriManagerX Support <support@agrimanagerx.com>',
      to: Array.isArray(opts.to) ? opts.to : [opts.to],
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Resend error ${res.status}: ${body}`)
  }
}

import { useState, useRef, type ChangeEvent, type FormEvent } from 'react'
import { Send, CheckCircle, AlertCircle, ShieldCheck } from 'lucide-react'
import { trackEvent } from '../../../../shared/utils/analytics'
import { SUPPORT_EMAIL } from '../../config/contact'

// ── Contact — full form matching the reference "Get in Touch" section ──────────────
// Mirrors the validation / honeypot / arithmetic-captcha / Supabase submit flow of
// the standalone ContactSection, restyled in the homepage (ag-*) design system.

type Status = 'idle' | 'submitting' | 'success' | 'error'
type FormValues = { name: string; email: string; phone: string; message: string }
type FormErrors = Partial<Record<keyof FormValues | 'captcha', string>>

const WHATSAPP = 'https://wa.me/2348035014742'

function newChallenge() {
  const a = Math.floor(Math.random() * 9) + 1
  const b = Math.floor(Math.random() * 9) + 1
  return { a, b, answer: a + b }
}

function validate(v: FormValues, captcha: string, expected: number): FormErrors {
  const e: FormErrors = {}
  if (!v.email.trim()) e.email = 'Email is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Enter a valid email address'
  if (!v.phone.trim()) e.phone = 'Phone number is required'
  else if (v.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a valid phone number'
  if (!v.message.trim()) e.message = 'Please enter your message'
  else if (v.message.trim().length < 10) e.message = 'Message must be at least 10 characters'
  if (!captcha.trim()) e.captcha = 'Please answer the human check'
  else if (parseInt(captcha.trim(), 10) !== expected) e.captcha = 'Incorrect answer. Please try again.'
  return e
}

const inputCls =
  'w-full rounded-xl border border-ag-border bg-ag-surface px-4 py-3 text-ag-ink placeholder:text-ag-body/60 outline-none transition-colors focus:border-ag-400 focus:ring-2 focus:ring-ag-400/40'

export default function Contact() {
  const [values, setValues] = useState<FormValues>({ name: '', email: '', phone: '', message: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [status, setStatus] = useState<Status>('idle')
  const [challenge, setChallenge] = useState(newChallenge)
  const [captcha, setCaptcha] = useState('')
  const honeypot = useRef<HTMLInputElement>(null)

  const set = (f: keyof FormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [f]: e.target.value }))
    if (errors[f]) setErrors((er) => ({ ...er, [f]: undefined }))
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (honeypot.current?.value) { setStatus('success'); return }
    const errs = validate(values, captcha, challenge.answer)
    if (Object.keys(errs).length > 0) {
      if (errs.captcha) { setChallenge(newChallenge()); setCaptcha('') }
      setErrors(errs)
      return
    }
    setStatus('submitting')
    try {
      const { supabase } = await import('../../../../core/config/supabase')
      const { error } = await supabase.from('contact_messages').insert({
        name: values.name.trim() || null,
        email: values.email.trim(),
        phone: values.phone.trim(),
        message: values.message.trim(),
      })
      if (error) throw error
      setStatus('success')
      trackEvent('Contact Form Submitted', { source: 'home' })
    } catch {
      setStatus('error')
    }
  }

  return (
    <section id="contact" className="bg-ag-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ag-border md:p-10 lg:p-14">
          <h2 className="text-display-md font-bold tracking-tight text-ag-ink">
            Get <span className="text-ag-600">in Touch</span>
          </h2>
          <p className="mt-2 text-lg text-ag-body">Have a question or feedback? We’d love to hear from you.</p>

          {/* Contact channels */}
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-sm text-ag-body">Email</p>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 block text-lg font-semibold text-ag-ink hover:text-ag-700">{SUPPORT_EMAIL}</a>
            </div>
            <div>
              <p className="text-sm text-ag-body">WhatsApp Support</p>
              <a href={WHATSAPP} className="mt-1 block text-lg font-semibold text-ag-ink hover:text-ag-700">+234 803 501 4742</a>
            </div>
            <div>
              <p className="text-sm text-ag-body">Social media</p>
              <div className="mt-2 flex items-center gap-3">
                <a href="https://x.com/agrimanagerx" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)" className="grid size-9 place-items-center rounded-full bg-ag-surface ring-1 ring-ag-border transition-colors hover:bg-ag-subtle">
                  <img src="/newhome/media/logo-x.svg" alt="" className="size-4" aria-hidden />
                </a>
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-9 place-items-center rounded-full bg-ag-surface ring-1 ring-ag-border transition-colors hover:bg-ag-subtle">
                  <img src="/newhome/media/logo-whatsapp.svg" alt="" className="size-4" aria-hidden />
                </a>
              </div>
            </div>
          </div>

          {status === 'success' ? (
            <div className="mt-8 rounded-2xl border border-ag-200 bg-ag-subtle p-8 text-center">
              <CheckCircle size={44} className="mx-auto mb-3 text-ag-600" />
              <h3 className="text-lg font-bold text-ag-ink">Message sent!</h3>
              <p className="mt-1 text-ag-body">Thanks for reaching out. We’ll get back to you shortly.</p>
              <button
                onClick={() => { setStatus('idle'); setValues({ name: '', email: '', phone: '', message: '' }); setChallenge(newChallenge()); setCaptcha('') }}
                className="mt-5 text-sm font-semibold text-ag-600 hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
              {status === 'error' && (
                <div className="flex items-start gap-3 rounded-xl border border-code-coral/40 bg-code-coral/10 p-3.5">
                  <AlertCircle size={18} className="mt-0.5 shrink-0 text-code-coral" />
                  <p className="text-sm text-ag-ink">
                    Something went wrong. Please try again or{' '}
                    <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold underline">chat with us on WhatsApp</a>.
                  </p>
                </div>
              )}

              <div className="grid gap-5 md:grid-cols-3">
                <div>
                  <label htmlFor="c-name" className="mb-1.5 block text-sm font-semibold text-ag-ink">Name <span className="font-normal text-ag-body">(optional)</span></label>
                  <input id="c-name" type="text" value={values.name} onChange={set('name')} placeholder="Your name" autoComplete="name" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="c-email" className="mb-1.5 block text-sm font-semibold text-ag-ink">Email <span className="text-code-coral">*</span></label>
                  <input id="c-email" type="email" value={values.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" className={`${inputCls} ${errors.email ? 'border-code-coral focus:ring-code-coral/40' : ''}`} />
                  {errors.email && <p className="mt-1 text-xs text-code-coral">{errors.email}</p>}
                </div>
                <div>
                  <label htmlFor="c-phone" className="mb-1.5 block text-sm font-semibold text-ag-ink">Phone number <span className="text-code-coral">*</span></label>
                  <input id="c-phone" type="tel" value={values.phone} onChange={set('phone')} placeholder="+254 712 345 678" autoComplete="tel" className={`${inputCls} ${errors.phone ? 'border-code-coral focus:ring-code-coral/40' : ''}`} />
                  {errors.phone && <p className="mt-1 text-xs text-code-coral">{errors.phone}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="c-message" className="mb-1.5 block text-sm font-semibold text-ag-ink">Message <span className="text-code-coral">*</span></label>
                <textarea id="c-message" value={values.message} onChange={set('message')} placeholder="How can we help you?" rows={5} className={`${inputCls} resize-y ${errors.message ? 'border-code-coral focus:ring-code-coral/40' : ''}`} />
                {errors.message && <p className="mt-1 text-xs text-code-coral">{errors.message}</p>}
              </div>

              {/* Honeypot */}
              <div aria-hidden="true" style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', height: 0, overflow: 'hidden' }}>
                <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
              </div>

              {/* Human check */}
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-ag-ink">
                  <ShieldCheck size={16} className="shrink-0 text-ag-600" /> Human check
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <p className="text-ag-body">What is <strong className="text-ag-ink">{challenge.a} + {challenge.b}</strong>?</p>
                  <input
                    type="number" inputMode="numeric" value={captcha}
                    onChange={(e) => { setCaptcha(e.target.value); if (errors.captcha) setErrors((er) => ({ ...er, captcha: undefined })) }}
                    placeholder="Your answer" autoComplete="off"
                    className={`w-36 rounded-xl border border-ag-border bg-ag-surface px-4 py-2.5 text-ag-ink placeholder:text-ag-body/60 outline-none focus:border-ag-400 focus:ring-2 focus:ring-ag-400/40 ${errors.captcha ? 'border-code-coral focus:ring-code-coral/40' : ''}`}
                  />
                </div>
                {errors.captcha && <p className="mt-1 text-xs text-code-coral">{errors.captcha}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" disabled={status === 'submitting'} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ag-600 px-7 font-semibold text-white transition-colors hover:bg-ag-700 disabled:cursor-not-allowed disabled:opacity-60">
                  {status === 'submitting' ? (
                    <><span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> Sending…</>
                  ) : (
                    <><Send size={16} /> Send Message</>
                  )}
                </button>
                <p className="text-sm text-ag-body">We typically respond within 24 hours on business days.</p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

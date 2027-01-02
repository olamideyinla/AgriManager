import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronLeft, ChevronRight, Loader2, CheckCircle, Eye, EyeOff, Building2, Plus, X } from 'lucide-react'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { COUNTRY_OPTIONS } from '../../core/config/currencies'

// ── Schemas ────────────────────────────────────────────────────────────────────

const step1Schema = z.object({
  businessName:       z.string().min(2, 'Business name is required'),
  businessCategory:   z.string().min(1, 'Select your business category'),
  country:            z.string().min(1, 'Select your country'),
  operatingLocations: z.string().optional(),
  website:            z.string().optional(),
  contactName:        z.string().min(2, 'Contact person is required'),
  email:              z.string().email('Enter a valid business email'),
  phone:              z.string().min(7, 'Phone / WhatsApp is required'),
})

const step2Schema = z.object({
  networkSize:          z.string().min(1, 'Select your approximate network size'),
  proposedCollaboration: z.string().min(30, 'Please describe the proposed collaboration (at least 30 characters)'),
})

const step3Schema = z.object({
  password:        z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Confirm your password'),
  agreeTerms:      z.literal(true, { message: 'You must agree to the partner terms' }),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type Step1Data = z.infer<typeof step1Schema>
type Step2Data = z.infer<typeof step2Schema>
type Step3Data = z.infer<typeof step3Schema>

interface Representative { name: string; email: string }

// ── Constants ──────────────────────────────────────────────────────────────────

const COUNTRIES = COUNTRY_OPTIONS.filter(c => c.code !== 'DEFAULT').map(c => c.name)

const BUSINESS_CATEGORIES = [
  'Input Supplier (feed, seed, fertilizer)',
  'Equipment / Machinery Dealer',
  'Agricultural Finance / Insurance',
  'Agro-processing',
  'Veterinary / Animal Health Supplier',
  'Agricultural Consultancy',
  'Other',
]

const NETWORK_SIZES = [
  '10 – 50 customers',
  '51 – 200 customers',
  '201 – 500 customers',
  '500+ customers',
]

const STEPS = [
  { number: 1, label: 'Business Details' },
  { number: 2, label: 'Network' },
  { number: 3, label: 'Set Password' },
]

// ── Step Indicator ─────────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {STEPS.map((s, i) => (
        <div key={s.number} className="flex items-center gap-2">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              s.number < current
                ? 'bg-primary-600 text-white'
                : s.number === current
                ? 'bg-white text-primary-700 ring-2 ring-primary-600'
                : 'bg-white/20 text-white/50'
            }`}>
              {s.number < current ? <CheckCircle size={16} /> : s.number}
            </div>
            <span className={`text-xs font-medium whitespace-nowrap ${
              s.number === current ? 'text-white' : 'text-white/50'
            }`}>{s.label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-10 h-px mb-5 ${s.number < current ? 'bg-primary-400' : 'bg-white/20'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

// ── Input helpers ──────────────────────────────────────────────────────────────

function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {hint && <span className="text-gray-400 font-normal ml-1">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function BusinessPartnerApplyPage() {
  const navigate = useNavigate()
  usePageMeta('Register Your Business — AgriManagerX Partners', 'Register your agricultural business as an AgriManagerX Business Partner and earn standard commissions introducing AgriManagerX to your customers.')

  const [step, setStep] = useState(1)
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null)
  const [step2Data, setStep2Data] = useState<Step2Data | null>(null)
  const [representatives, setRepresentatives] = useState<Representative[]>([])
  const [repName, setRepName] = useState('')
  const [repEmail, setRepEmail] = useState('')
  const [submitted,    setSubmitted]    = useState(false)
  const [serverError,  setServerError]  = useState<string | null>(null)
  const [showPw,       setShowPw]       = useState(false)
  const [showConfirm,  setShowConfirm]  = useState(false)

  const form1 = useForm<Step1Data>({ resolver: zodResolver(step1Schema) })
  const form2 = useForm<Step2Data>({ resolver: zodResolver(step2Schema) })
  const form3 = useForm<Step3Data>({ resolver: zodResolver(step3Schema) })

  const addRepresentative = () => {
    if (!repName.trim() || !repEmail.trim() || representatives.length >= 3) return
    setRepresentatives(reps => [...reps, { name: repName.trim(), email: repEmail.trim() }])
    setRepName('')
    setRepEmail('')
  }
  const removeRepresentative = (idx: number) => {
    setRepresentatives(reps => reps.filter((_, i) => i !== idx))
  }

  // ── Submit handlers ──────────────────────────────────────────────────────────

  const onStep1 = (data: Step1Data) => { setStep1Data(data); setStep(2) }
  const onStep2 = (data: Step2Data) => { setStep2Data(data); setStep(3) }

  const onStep3 = async (data: Step3Data) => {
    if (!step1Data || !step2Data) return
    setServerError(null)
    try {
      const { partnerSupabase } = await import('../../core/config/supabase-partner')
      const { data: authData, error: authErr } = await partnerSupabase.auth.signUp({
        email:    step1Data.email,
        password: data.password,
      })
      if (authErr)        { setServerError(authErr.message); return }
      if (!authData.user) { setServerError('Account creation failed. Please try again.'); return }

      const notes = [
        `Network: ${step2Data.networkSize}`,
        `Proposed collaboration: ${step2Data.proposedCollaboration}`,
      ].join('\n')

      const { error: insertErr } = await partnerSupabase.from('partners').insert({
        user_id:             authData.user.id,
        full_name:           step1Data.contactName,
        email:               step1Data.email,
        phone:               step1Data.phone,
        country:             step1Data.country,
        notes,
        status:              'pending',
        tier:                'standard',
        partner_category:    'business',
        business_name:       step1Data.businessName,
        business_website:    step1Data.website || null,
        business_category:   step1Data.businessCategory,
        operating_locations: step1Data.operatingLocations || null,
        representatives,
      })

      if (insertErr) { setServerError(insertErr.message); return }

      await partnerSupabase.auth.signOut()
      setSubmitted(true)
    } catch (e: unknown) {
      setServerError((e as Error)?.message ?? 'Something went wrong. Please try again.')
    }
  }

  // ── Success screen ───────────────────────────────────────────────────────────

  if (submitted) {
    return (
      <div className="min-h-dvh bg-gradient-to-br from-primary-800 to-primary-950 flex items-center justify-center px-6">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={36} className="text-primary-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Application Received</h1>
          <p className="text-gray-500 text-sm leading-relaxed mb-2">
            Thank you for registering {step1Data?.businessName} as an AgriManagerX Business Partner.
          </p>
          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            Our team will review your application and contact you within <strong className="text-gray-700">3 business days</strong>. Check your inbox — including your spam folder.
          </p>
          <button onClick={() => navigate('/partners')} className="btn-primary w-full">
            Back to Partner Program
          </button>
        </div>
      </div>
    )
  }

  // ── Form layout ──────────────────────────────────────────────────────────────

  return (
    <div className="min-h-dvh bg-gradient-to-br from-primary-800 to-primary-950 flex flex-col">
      {/* Top bar */}
      <div className="px-4 pt-5 pb-2 flex items-center gap-3">
        <button
          onClick={() => step > 1 ? setStep(s => s - 1) : navigate('/partners')}
          className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1">
          <p className="text-white font-bold text-sm">AgriManagerX</p>
          <p className="text-primary-300 text-xs">Business Partner Registration</p>
        </div>
        <button onClick={() => navigate('/partners/signin')} className="text-xs text-primary-300 hover:text-white font-medium">
          Sign In
        </button>
      </div>

      <div className="px-4 pt-6 pb-2">
        <StepIndicator current={step} />
      </div>

      <div className="flex-1 px-4 pb-8">
        <div className="bg-white rounded-3xl shadow-2xl max-w-lg mx-auto overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-lg">
              {step === 1 && 'Business Details'}
              {step === 2 && 'Your Network & Collaboration'}
              {step === 3 && 'Create Portal Password'}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {step === 1 && 'Your business will be registered under the same standard commission programme as individual partners'}
              {step === 2 && 'Help us understand your customer network and how you\'d like to collaborate'}
              {step === 3 && 'You will use this to access your business partner dashboard once approved'}
            </p>
          </div>

          <div className="px-6 py-5">
            {serverError && (
              <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                {serverError}
              </div>
            )}

            {/* ── Step 1 ── */}
            {step === 1 && (
              <form onSubmit={form1.handleSubmit(onStep1)} className="space-y-4">
                <Field label="Business Name" error={form1.formState.errors.businessName?.message}>
                  <input {...form1.register('businessName')} type="text" placeholder="Green Valley Agro Supplies" className="input-base" autoFocus />
                </Field>

                <Field label="Business Category" error={form1.formState.errors.businessCategory?.message}>
                  <select {...form1.register('businessCategory')} className="input-base bg-white">
                    <option value="">Select…</option>
                    {BUSINESS_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Country" error={form1.formState.errors.country?.message}>
                    <select {...form1.register('country')} className="input-base">
                      <option value="">Select…</option>
                      {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </Field>
                  <Field label="Operating Locations" hint="optional">
                    <input {...form1.register('operatingLocations')} type="text" placeholder="e.g. Lagos, Ibadan" className="input-base" />
                  </Field>
                </div>

                <Field label="Website" hint="optional">
                  <input {...form1.register('website')} type="text" placeholder="https://…" className="input-base" />
                </Field>

                <Field label="Contact Person" error={form1.formState.errors.contactName?.message}>
                  <input {...form1.register('contactName')} type="text" placeholder="Jane Okafor" className="input-base" />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Business Email" error={form1.formState.errors.email?.message}>
                    <input {...form1.register('email')} type="email" placeholder="you@business.com" className="input-base" />
                  </Field>
                  <Field label="Phone / WhatsApp" error={form1.formState.errors.phone?.message}>
                    <input {...form1.register('phone')} type="tel" placeholder="+234 800 000 0000" className="input-base" />
                  </Field>
                </div>

                <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
                  Continue <ChevronRight size={16} />
                </button>
              </form>
            )}

            {/* ── Step 2 ── */}
            {step === 2 && (
              <form onSubmit={form2.handleSubmit(onStep2)} className="space-y-4">
                <Field
                  label="How many customers/farmers does your business reach?"
                  error={form2.formState.errors.networkSize?.message}
                >
                  <div className="grid grid-cols-2 gap-2">
                    {NETWORK_SIZES.map(size => {
                      const val = form2.watch('networkSize')
                      return (
                        <label key={size} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                          val === size
                            ? 'border-primary-500 bg-primary-50 text-primary-700 font-medium'
                            : 'border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}>
                          <input {...form2.register('networkSize')} type="radio" value={size} className="sr-only" />
                          {size}
                        </label>
                      )
                    })}
                  </div>
                  {form2.formState.errors.networkSize && (
                    <p className="mt-1 text-xs text-red-600">{form2.formState.errors.networkSize.message}</p>
                  )}
                </Field>

                <Field
                  label="Proposed Collaboration"
                  hint="min. 30 chars"
                  error={form2.formState.errors.proposedCollaboration?.message}
                >
                  <textarea
                    {...form2.register('proposedCollaboration')}
                    rows={3}
                    placeholder="How would you like to introduce AgriManagerX to your customers?"
                    className="input-base resize-none"
                  />
                </Field>

                <Field label="Representatives" hint="optional, up to 3">
                  <div className="space-y-2">
                    {representatives.map((rep, i) => (
                      <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                        <span className="flex-1 text-sm text-gray-700 truncate">{rep.name} · {rep.email}</span>
                        <button type="button" onClick={() => removeRepresentative(i)} className="text-gray-400 hover:text-red-500">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    {representatives.length < 3 && (
                      <div className="flex items-center gap-2">
                        <input value={repName} onChange={e => setRepName(e.target.value)} type="text" placeholder="Name" className="input-base flex-1" />
                        <input value={repEmail} onChange={e => setRepEmail(e.target.value)} type="email" placeholder="Email" className="input-base flex-1" />
                        <button type="button" onClick={addRepresentative} className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary-50 text-primary-600 hover:bg-primary-100 flex-shrink-0">
                          <Plus size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </Field>

                <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
                  Continue <ChevronRight size={16} />
                </button>
              </form>
            )}

            {/* ── Step 3 ── */}
            {step === 3 && (
              <form onSubmit={form3.handleSubmit(onStep3)} className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
                  <strong>Remember this password.</strong> You will use it to sign in to your business partner portal once your application is approved.
                </div>

                <Field label="Password" error={form3.formState.errors.password?.message}>
                  <div className="relative">
                    <input
                      {...form3.register('password')}
                      type={showPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      className="input-base pr-10"
                    />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                      {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </Field>

                <Field label="Confirm Password" error={form3.formState.errors.confirmPassword?.message}>
                  <div className="relative">
                    <input
                      {...form3.register('confirmPassword')}
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      className="input-base pr-10"
                    />
                    <button type="button" onClick={() => setShowConfirm(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                      {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </Field>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    {...form3.register('agreeTerms')}
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 text-primary-600 rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-600 leading-relaxed">
                    I agree to the{' '}
                    <a href="/partners" className="text-primary-600 hover:underline font-medium">
                      AgriManagerX Partner Terms
                    </a>
                    . I confirm I am authorised to register this business, and commissions are earned per the published schedule.
                  </span>
                </label>
                {form3.formState.errors.agreeTerms && (
                  <p className="text-xs text-red-600">{form3.formState.errors.agreeTerms.message}</p>
                )}

                <button
                  type="submit"
                  disabled={form3.formState.isSubmitting}
                  className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
                >
                  {form3.formState.isSubmitting
                    ? <Loader2 size={20} className="animate-spin" />
                    : <><Building2 size={16} /> Submit Application</>}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

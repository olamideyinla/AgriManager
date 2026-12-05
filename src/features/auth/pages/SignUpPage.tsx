import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronLeft, Eye, EyeOff, Loader2, Zap, Crown, Ticket } from 'lucide-react'
import { useAuthStore } from '../../../stores/auth-store'
import { supabase } from '../../../core/config/supabase'
import { getCurrencyConfig } from '../../../core/config/currencies'
import { usePageTitle } from '../../../shared/hooks/usePageTitle'
import { trackEvent } from '../../../shared/utils/analytics'

// ── Schemas ───────────────────────────────────────────────────────────────────

const step1Schema = z.object({
  fullName:    z.string().min(2, 'Full name is required'),
  email:       z.string().min(1, 'Email is required').email('Enter a valid email'),
  partnerCode: z.string().optional(),
})

const step2Schema = z.object({
  farmName: z.string().min(2, 'Farm name is required'),
  country:  z.string().min(1, 'Select your country'),
})

const step3Schema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type Step1Form = z.infer<typeof step1Schema>
type Step2Form = z.infer<typeof step2Schema>
type Step3Form = z.infer<typeof step3Schema>

// ── Country list (sorted alphabetically; currency is derived automatically) ───

const COUNTRIES = [
  { code: 'AU',      name: 'Australia' },
  { code: 'BD',      name: 'Bangladesh' },
  { code: 'BR',      name: 'Brazil' },
  { code: 'CA',      name: 'Canada' },
  { code: 'CI',      name: "Côte d'Ivoire" },
  { code: 'CM',      name: 'Cameroon' },
  { code: 'CO',      name: 'Colombia' },
  { code: 'EG',      name: 'Egypt' },
  { code: 'ET',      name: 'Ethiopia' },
  { code: 'GB',      name: 'United Kingdom' },
  { code: 'GH',      name: 'Ghana' },
  { code: 'ID',      name: 'Indonesia' },
  { code: 'IN',      name: 'India' },
  { code: 'KE',      name: 'Kenya' },
  { code: 'MW',      name: 'Malawi' },
  { code: 'MX',      name: 'Mexico' },
  { code: 'NG',      name: 'Nigeria' },
  { code: 'PH',      name: 'Philippines' },
  { code: 'PK',      name: 'Pakistan' },
  { code: 'RW',      name: 'Rwanda' },
  { code: 'SN',      name: 'Senegal' },
  { code: 'TZ',      name: 'Tanzania' },
  { code: 'UG',      name: 'Uganda' },
  { code: 'US',      name: 'United States' },
  { code: 'VN',      name: 'Vietnam' },
  { code: 'ZA',      name: 'South Africa' },
  { code: 'ZM',      name: 'Zambia' },
  { code: 'DEFAULT', name: 'Other country' },
]

// ── Step indicator ────────────────────────────────────────────────────────────

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-all duration-300 ${
            i < current
              ? 'bg-primary-500 flex-1'
              : i === current
              ? 'bg-primary-400 flex-[2]'
              : 'bg-gray-200 flex-1'
          }`}
        />
      ))}
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function SignUpPage() {
  usePageTitle('Create Account')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const plan = searchParams.get('plan') as 'free' | 'pro' | 'x' | null
  const { signUp, isLoading, error, clearError } = useAuthStore()

  const [step, setStep] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [step1Data, setStep1Data] = useState<Step1Form | null>(null)
  const [step2Data, setStep2Data] = useState<Step2Form | null>(null)

  // Capture ?ref= from URL into localStorage AND pre-fill the partner code field
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref')
    if (ref) {
      localStorage.setItem('agri-ref-code', ref.toUpperCase())
      step1Form.setValue('partnerCode', ref.toUpperCase())
    } else {
      // Pre-fill from any previously stored code (e.g. navigated away and back)
      const stored = localStorage.getItem('agri-ref-code')
      if (stored) step1Form.setValue('partnerCode', stored)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const step1Form = useForm<Step1Form>({ resolver: zodResolver(step1Schema) })
  const step2Form = useForm<Step2Form>({
    resolver: zodResolver(step2Schema),
    defaultValues: { country: '' },
  })
  const step3Form = useForm<Step3Form>({ resolver: zodResolver(step3Schema) })

  const handleBack = () => {
    clearError()
    if (step > 0) setStep(s => s - 1)
    else navigate('/auth/welcome')
  }

  const onStep1Submit = (data: Step1Form) => {
    clearError()
    // Persist partner code from manual entry (uppercased so RPC match works)
    const code = data.partnerCode?.trim().toUpperCase()
    if (code) localStorage.setItem('agri-ref-code', code)
    setStep1Data(data)
    setStep(1)
  }

  const onStep2Submit = (data: Step2Form) => {
    clearError()
    setStep2Data(data)
    setStep(2)
  }

  const onStep3Submit = async (data: Step3Form) => {
    if (!step1Data || !step2Data) return

    await signUp({
      fullName: step1Data.fullName,
      phone: '',
      email: step1Data.email,
      farmName: step2Data.farmName,
      country: step2Data.country,
      password: data.password,
    })

    // Registration conversion event — fire once the account is created, whether
    // or not email confirmation is pending. Routed to Plausible + GA4.
    const state = useAuthStore.getState()
    if (!state.error) {
      trackEvent('sign_up', { plan: plan || 'free' })
    }

    // If no error but not authenticated — email confirmation required
    if (!state.error && !state.isAuthenticated) {
      navigate('/auth/signin')
      return
    }

    // Record partner referral if a ref code was captured
    if (state.isAuthenticated && state.appUser) {
      const refCode = localStorage.getItem('agri-ref-code')
      if (refCode) {
        await supabase.rpc('record_partner_referral', {
          ref_code:  refCode,
          org_id:    state.appUser.organizationId,
          ref_email: step1Data?.email ?? '',
        }).catch(() => {}) // non-fatal — never block signup
        localStorage.removeItem('agri-ref-code')
      }
    }

    // If authenticated and came from a paid plan CTA, go to subscription page
    if (state.isAuthenticated && (plan === 'pro' || plan === 'x')) {
      navigate('/settings/subscription')
      return
    }
    // Otherwise GuestRoute auto-redirects to /dashboard
  }

  const stepTitles = ['Your Details', 'Your Farm', 'Set Password']

  return (
    <div className="h-dvh flex flex-col bg-white safe-top safe-bottom">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        <button onClick={handleBack} className="touch-target text-gray-600 rounded-lg">
          <ChevronLeft size={24} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900">Create Account</h1>
            {plan === 'pro' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
                <Zap size={10} /> Pro
              </span>
            )}
            {plan === 'x' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                <Crown size={10} /> X
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500">{stepTitles[step]}</p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="px-6 pb-4">
        <StepIndicator current={step} total={3} />
        <p className="text-xs text-gray-400 mt-1.5">Step {step + 1} of 3</p>
      </div>

      <div className="flex-1 overflow-y-auto px-6">
        {/* Error banner */}
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {error}
          </div>
        )}

        {/* ── Step 1: Personal details ── */}
        {step === 0 && (
          <form onSubmit={step1Form.handleSubmit(onStep1Submit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                {...step1Form.register('fullName')}
                type="text"
                autoComplete="name"
                placeholder="John Farmer"
                className="input-base"
              />
              {step1Form.formState.errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{step1Form.formState.errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                {...step1Form.register('email')}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="input-base"
              />
              {step1Form.formState.errors.email && (
                <p className="mt-1 text-xs text-red-600">{step1Form.formState.errors.email.message}</p>
              )}
            </div>

            {/* Partner Code — optional */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Partner / Referral Code{' '}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <Ticket size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  {...step1Form.register('partnerCode')}
                  type="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  placeholder="e.g. JOHN-NG-47"
                  className="input-base pl-9 uppercase placeholder:normal-case"
                  onChange={e => {
                    step1Form.setValue('partnerCode', e.target.value.toUpperCase())
                  }}
                />
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Enter the code from the person who referred you, if any.
              </p>
            </div>

            <button type="submit" className="btn-primary w-full mt-2">Next</button>
          </form>
        )}

        {/* ── Step 2: Farm details ── */}
        {step === 1 && (
          <form onSubmit={step2Form.handleSubmit(onStep2Submit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Farm Name</label>
              <input
                {...step2Form.register('farmName')}
                type="text"
                placeholder="My Farm"
                className="input-base"
              />
              {step2Form.formState.errors.farmName && (
                <p className="mt-1 text-xs text-red-600">{step2Form.formState.errors.farmName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
              <select {...step2Form.register('country')} className="input-base">
                <option value="">Select your country…</option>
                {COUNTRIES.map(c => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
              {step2Form.formState.errors.country && (
                <p className="mt-1 text-xs text-red-600">{step2Form.formState.errors.country.message}</p>
              )}
              {(() => {
                const selected = step2Form.watch('country')
                if (!selected) return null
                const cfg = getCurrencyConfig(selected)
                return (
                  <p className="mt-1 text-xs text-gray-500">
                    Currency: <span className="font-medium text-gray-700">{cfg.code} ({cfg.symbol})</span>
                  </p>
                )
              })()}
            </div>

            <button type="submit" className="btn-primary w-full mt-2">Next</button>
          </form>
        )}

        {/* ── Step 3: Password ── */}
        {step === 2 && (
          <form onSubmit={step3Form.handleSubmit(onStep3Submit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  {...step3Form.register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  className="input-base pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {step3Form.formState.errors.password && (
                <p className="mt-1 text-xs text-red-600">{step3Form.formState.errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  {...step3Form.register('confirmPassword')}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  className="input-base pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {step3Form.formState.errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{step3Form.formState.errors.confirmPassword.message}</p>
              )}
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full mt-2">
              {isLoading
                ? <Loader2 size={20} className="mx-auto animate-spin" />
                : 'Create Account'}
            </button>
          </form>
        )}

        {/* Sign in link */}
        <div className="mt-8 text-center pb-6">
          <span className="text-sm text-gray-500">Already have an account? </span>
          <button
            onClick={() => navigate('/auth/signin')}
            className="text-sm text-primary-600 font-medium"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  )
}

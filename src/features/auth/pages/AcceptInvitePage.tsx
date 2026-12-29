import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, KeyRound, AlertCircle } from 'lucide-react'
import { useAuthStore } from '../../../stores/auth-store'
import { AuthShell } from '../AuthShell'
import { authInput, authPrimaryBtn } from '../auth-styles'

// ── Schemas ───────────────────────────────────────────────────────────────────

const phoneSchema = z.object({
  phone: z.string().min(6, 'Enter your phone number'),
})

const codeSchema = z.object({
  inviteCode: z.string().min(4, 'Enter the invite code').max(10),
})

type PhoneForm = z.infer<typeof phoneSchema>
type CodeForm  = z.infer<typeof codeSchema>

// ── Component ─────────────────────────────────────────────────────────────────

export default function AcceptInvitePage() {
  const navigate = useNavigate()
  const { acceptInvite, isLoading, error, clearError } = useAuthStore()

  const [step, setStep]            = useState<'phone' | 'code'>('phone')
  const [submittedPhone, setPhone] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { clearError() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll to top whenever an error appears so it's always visible
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [error])

  const phoneForm = useForm<PhoneForm>({ resolver: zodResolver(phoneSchema) })
  const codeForm  = useForm<CodeForm>({ resolver: zodResolver(codeSchema) })

  const onPhoneSubmit = (data: PhoneForm) => {
    // Normalise: ensure a leading + so the auth store can process any format
    const raw = data.phone.trim().replace(/\s/g, '')
    const phone = raw.startsWith('+') ? raw : `+${raw}`
    setPhone(phone)
    clearError()
    setStep('code')
  }

  const onCodeSubmit = async (data: CodeForm) => {
    await acceptInvite(submittedPhone, data.inviteCode)
    // isAuthenticated → GuestRoute redirects to home
  }

  const stepNumber = step === 'phone' ? 1 : 2

  return (
    <AuthShell
      title="Worker Sign In"
      subtitle={`Step ${stepNumber} of 2`}
      onBack={() => {
        if (step === 'phone') navigate('/auth/welcome')
        else { clearError(); setStep('phone') }
      }}
    >
      <div ref={scrollRef}>
        {/* Step progress */}
        <div className="mb-6 flex gap-1.5">
          {[1, 2].map(n => (
            <div key={n} className={`h-1 flex-1 rounded-full transition-colors ${n <= stepNumber ? 'bg-ag-600' : 'bg-ag-border'}`} />
          ))}
        </div>

        {/* ── Step 1: Phone number ─────────────────────────────────────────── */}
        {step === 'phone' && (
          <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-5">
            <div>
              <h2 className="mb-0.5 text-base font-semibold text-ag-ink">Enter your phone number</h2>
              <p className="mb-4 text-sm text-ag-body">Use the phone number your farm owner registered you with.</p>
              <label className="mb-1.5 block text-sm font-semibold text-ag-ink">Phone Number</label>
              <input
                {...phoneForm.register('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                className={`${authInput} text-lg`}
              />
              {phoneForm.formState.errors.phone && (
                <p className="mt-1 text-xs text-code-coral">{phoneForm.formState.errors.phone.message}</p>
              )}
            </div>

            <button type="submit" className={authPrimaryBtn}>Next</button>
          </form>
        )}

        {/* ── Step 2: Invite code ───────────────────────────────────────────── */}
        {step === 'code' && (
          <form onSubmit={codeForm.handleSubmit(onCodeSubmit)} className="space-y-5">
            <div className="mb-2 flex flex-col items-center text-center">
              <div className="mb-3 grid size-16 place-items-center rounded-2xl bg-ag-subtle">
                <KeyRound size={28} className="text-ag-600" />
              </div>
              <h2 className="text-base font-semibold text-ag-ink">Enter your access code</h2>
              <p className="mt-1 text-sm text-ag-body">
                New workers: use the code from your invitation message.<br />
                Returning workers: use the same code you joined with.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ag-ink">Access Code</label>
              <input
                {...codeForm.register('inviteCode')}
                type="text"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={10}
                placeholder="e.g. XK7R4M"
                className={`${authInput} text-center text-2xl uppercase tracking-widest`}
                onChange={e => codeForm.setValue('inviteCode', e.target.value.toUpperCase())}
              />
              {codeForm.formState.errors.inviteCode && (
                <p className="mt-1 text-xs text-code-coral">{codeForm.formState.errors.inviteCode.message}</p>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-code-coral/30 bg-code-coral/10 px-4 py-3 text-sm text-ag-ink">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0 text-code-coral" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={isLoading} className={authPrimaryBtn}>
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : 'Join Farm'}
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  )
}

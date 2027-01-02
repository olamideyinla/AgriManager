import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronLeft, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react'
import { useInstitutionStore } from '../../stores/institution-store'
import { institutionSupabase } from '../../core/config/supabase-institution'

const schema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

function ForgotPasswordView({ onBack }: { onBack: () => void }) {
  const [email, setEmail]     = useState('')
  const [sent, setSent]       = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr]         = useState<string | null>(null)

  const handleSend = async () => {
    setErr(null)
    if (!email || !email.includes('@')) { setErr('Enter a valid email address'); return }
    setLoading(true)
    const { error } = await institutionSupabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/institutions/signin`,
    })
    setLoading(false)
    if (error) { setErr(error.message); return }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="text-center py-4">
        <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={28} className="text-green-500" />
        </div>
        <h3 className="font-bold text-gray-900 mb-2">Check your inbox</h3>
        <p className="text-sm text-gray-500 mb-6">
          We sent a password reset link to <strong>{email}</strong>.
        </p>
        <button onClick={onBack} className="text-sm text-primary-600 font-medium">Back to Sign In</button>
      </div>
    )
  }

  return (
    <>
      <div className="px-6 pt-6 pb-4 border-b border-gray-100">
        <h2 className="font-bold text-gray-900 text-lg">Reset Password</h2>
      </div>
      <div className="px-6 py-5 space-y-4">
        {err && <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{err}</div>}
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoFocus
          autoComplete="email"
          placeholder="you@example.com"
          className="input-base"
          onKeyDown={e => e.key === 'Enter' && handleSend()}
        />
        <button onClick={handleSend} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <Loader2 size={18} className="animate-spin" /> : 'Send Reset Link'}
        </button>
        <button onClick={onBack} className="w-full text-sm text-gray-400 hover:text-gray-600 text-center pt-1">
          Back to Sign In
        </button>
      </div>
    </>
  )
}

export default function InstitutionSignInPage() {
  const navigate = useNavigate()
  const { signIn, initialize, isLoading, error, clearError, membership, hasInitialized } = useInstitutionStore()
  const [showPw, setShowPw] = useState(false)
  const [showForgot, setShowForgot] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  useEffect(() => { void initialize() }, [initialize])

  useEffect(() => {
    if (hasInitialized && membership) {
      navigate('/institutions/portal', { replace: true })
    }
  }, [hasInitialized, membership, navigate])

  const onSubmit = async (data: FormData) => {
    clearError()
    await signIn(data.email, data.password)
    const state = useInstitutionStore.getState()
    if (!state.error && state.membership) {
      navigate('/institutions/portal', { replace: true })
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-primary-800 to-primary-950 flex flex-col">
      <div className="px-4 pt-5 pb-2 flex items-center gap-3">
        <button
          onClick={() => navigate('/')}
          className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1">
          <p className="text-white font-bold text-sm">AgriManagerX</p>
          <p className="text-primary-300 text-xs">Institution Portal</p>
        </div>
      </div>

      <div className="px-6 pt-8 pb-6 text-center">
        <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg viewBox="0 0 24 24" className="w-7 h-7 text-white fill-current">
            <path d="M12 2L2 7v2h20V7L12 2zm0 2.2L18.3 7H5.7L12 4.2zM4 11v8H2v2h20v-2h-2v-8h-2v8h-3v-8h-2v8h-2v-8H9v8H6v-8H4z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white mb-1">Institution Sign In</h1>
        <p className="text-primary-300 text-sm">Access your organization's sponsored licences</p>
      </div>

      <div className="flex-1 px-4 pb-8">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md mx-auto overflow-hidden">
          {showForgot ? (
            <ForgotPasswordView onBack={() => setShowForgot(false)} />
          ) : (
            <>
              <div className="px-6 pt-6 pb-4 border-b border-gray-100">
                <h2 className="font-bold text-gray-900 text-lg">Welcome back</h2>
                <p className="text-xs text-gray-400 mt-0.5">Sign in with your institution staff account</p>
              </div>

              <div className="px-6 py-5">
                {error && (
                  <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <input
                      {...register('email')}
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="input-base"
                      autoFocus
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-gray-700">Password</label>
                      <button type="button" onClick={() => setShowForgot(true)} className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        {...register('password')}
                        type={showPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Your password"
                        className="input-base pr-10"
                      />
                      <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                    {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || isLoading}
                    className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
                  >
                    {(isSubmitting || isLoading) ? <Loader2 size={20} className="animate-spin" /> : 'Sign In to Portal'}
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-gray-100 text-center">
                  <p className="text-xs text-gray-400">
                    Institution staff are added by invitation. Contact your organization's owner or{' '}
                    <button onClick={() => navigate('/contact')} className="text-primary-600 hover:text-primary-700">
                      our team
                    </button>{' '}
                    for access.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuthStore } from '../../../stores/auth-store'
import { usePageTitle } from '../../../shared/hooks/usePageTitle'
import { AuthShell } from '../AuthShell'
import { authInput, authPrimaryBtn } from '../auth-styles'

// ── Schema ────────────────────────────────────────────────────────────────────

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

// ── Component ─────────────────────────────────────────────────────────────────

export default function SignInPage() {
  usePageTitle('Sign In')
  const navigate = useNavigate()
  const { signInWithEmail, isLoading, error, clearError } = useAuthStore()

  const [showPassword, setShowPassword] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormValues) => {
    clearError()
    await signInWithEmail(data.email, data.password)
    // On success GuestRoute auto-redirects to role home
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your farm owner or manager account."
      onBack={() => navigate('/auth/welcome')}
      footer={
        <>
          Don't have an account?{' '}
          <button onClick={() => navigate('/auth/signup')} className="font-semibold text-ag-600 hover:underline">
            Create one
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-code-coral/30 bg-code-coral/10 px-4 py-3 text-sm text-ag-ink">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-ag-ink">Email</label>
          <input
            {...register('email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={authInput}
          />
          {errors.email && <p className="mt-1 text-xs text-code-coral">{errors.email.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-ag-ink">Password</label>
          <div className="relative">
            <input
              {...register('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••"
              className={`${authInput} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ag-body"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-code-coral">{errors.password.message}</p>}
        </div>

        <button
          type="button"
          onClick={() => navigate('/auth/forgot-password')}
          className="text-sm font-semibold text-ag-600 hover:underline"
        >
          Forgot password?
        </button>

        <button type="submit" disabled={isLoading} className={authPrimaryBtn}>
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : 'Sign In'}
        </button>
      </form>
    </AuthShell>
  )
}

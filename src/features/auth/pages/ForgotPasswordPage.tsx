import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle, Loader2 } from 'lucide-react'
import { env } from '../../../core/config/env'
import { newRequestId } from '../../../shared/utils/request-id'
import { AuthShell } from '../AuthShell'
import { authInput, authPrimaryBtn } from '../auth-styles'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
})

type FormData = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [sent, setSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    setError(null)
    try {
      const requestId = newRequestId()
      const res = await fetch(`${env.supabaseUrl}/functions/v1/request-password-reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.supabaseAnonKey}`,
          'X-Request-Id': requestId,
        },
        body: JSON.stringify({ email: data.email }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        console.warn(`[auth] request-password-reset (${requestId}) failed:`, json.error)
        setError(json.error ?? 'Something went wrong. Please try again.')
        return
      }
      setSent(true)
    } catch (e: unknown) {
      setError((e as Error)?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (sent) {
    return (
      <AuthShell title="Check your inbox" onBack={() => navigate('/auth/signin')}>
        <div className="flex flex-col items-center py-4 text-center">
          <div className="mb-4 grid size-16 place-items-center rounded-full bg-ag-subtle">
            <CheckCircle size={36} className="text-ag-600" />
          </div>
          <p className="max-w-xs text-sm text-ag-body">
            We've sent a password reset link to your email. Follow the instructions to set a new password.
          </p>
          <button onClick={() => navigate('/auth/signin')} className={`${authPrimaryBtn} mt-6`}>
            Back to Sign In
          </button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a link to reset your password."
      onBack={() => navigate('/auth/signin')}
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

        <button type="submit" disabled={isLoading} className={authPrimaryBtn}>
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : 'Send Reset Link'}
        </button>
      </form>
    </AuthShell>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, ChevronLeft, AlertCircle } from 'lucide-react'
import { useInstitutionStore } from '../../stores/institution-store'
import { institutionSupabase } from '../../core/config/supabase-institution'

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
})

type FormData = z.infer<typeof schema>

export default function InstitutionJoinPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const code = (params.get('code') ?? '').trim().toUpperCase()

  const { joinWithInvite, isLoading, error, clearError, membership } = useInstitutionStore()
  const [inviteState, setInviteState] = useState<'checking' | 'valid' | 'invalid'>('checking')
  const [institutionName, setInstitutionName] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    if (!code) { setInviteState('invalid'); return }
    void (async () => {
      const { data } = await institutionSupabase
        .from('institution_invites')
        .select('institution_id, institutions(name)')
        .eq('invite_code', code)
        .is('redeemed_at', null)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle()

      if (!data) { setInviteState('invalid'); return }
      const institutionRow = data.institutions as unknown as { name?: string } | { name?: string }[] | null
      const name = Array.isArray(institutionRow) ? institutionRow[0]?.name : institutionRow?.name
      setInstitutionName(name ?? 'your institution')
      setInviteState('valid')
    })()
  }, [code])

  useEffect(() => {
    if (membership) navigate('/institutions/portal', { replace: true })
  }, [membership, navigate])

  const onSubmit = async (data: FormData) => {
    clearError()
    await joinWithInvite(code, data.fullName, data.email, data.password)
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

      <div className="flex-1 px-4 py-8">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md mx-auto overflow-hidden">
          {inviteState === 'checking' && (
            <div className="px-6 py-10 text-center text-gray-400 text-sm">
              <Loader2 size={24} className="animate-spin mx-auto mb-3" />
              Checking your invite...
            </div>
          )}

          {inviteState === 'invalid' && (
            <div className="px-6 py-10 text-center">
              <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={28} className="text-red-400" />
              </div>
              <h2 className="font-bold text-gray-900 mb-2">Invite link invalid or expired</h2>
              <p className="text-sm text-gray-500 mb-6">
                Ask your institution's owner to send a new invite link.
              </p>
              <button onClick={() => navigate('/institutions/signin')} className="text-sm text-primary-600 font-medium">
                Go to sign in
              </button>
            </div>
          )}

          {inviteState === 'valid' && (
            <>
              <div className="px-6 pt-6 pb-4 border-b border-gray-100">
                <h2 className="font-bold text-gray-900 text-lg">Join {institutionName}</h2>
                <p className="text-xs text-gray-400 mt-0.5">Create your institution staff account</p>
              </div>
              <div className="px-6 py-5">
                {error && (
                  <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                    {error}
                  </div>
                )}
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input {...register('fullName')} autoFocus placeholder="Jane Doe" className="input-base" />
                    {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <input {...register('email')} type="email" autoComplete="email" placeholder="you@example.com" className="input-base" />
                    {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input {...register('password')} type="password" autoComplete="new-password" placeholder="At least 8 characters" className="input-base" />
                    {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || isLoading}
                    className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
                  >
                    {(isSubmitting || isLoading) ? <Loader2 size={20} className="animate-spin" /> : 'Create Account'}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

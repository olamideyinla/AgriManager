import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import { supabase } from '../../../core/config/supabase'
import { AuthShell } from '../AuthShell'
import { authInput, authPrimaryBtn } from '../auth-styles'

/**
 * Lands here from the password-reset email link. With flowType:'pkce', the
 * client's detectSessionInUrl ONLY auto-exchanges a `?code=` param — it does
 * NOT auto-parse legacy `#access_token=...&type=recovery` hash tokens (proven
 * via a real admin-generated recovery link landing on this exact page with a
 * hash, dead in the water with no fallback). Handle both: let auto-detection
 * run for the pkce case, and manually pull tokens out of the hash ourselves
 * for the implicit case.
 */
async function trySessionFromHash(): Promise<boolean> {
  if (!window.location.hash) return false
  const params = new URLSearchParams(window.location.hash.slice(1))
  const access_token = params.get('access_token')
  const refresh_token = params.get('refresh_token')
  if (!access_token || !refresh_token) return false
  const { error } = await supabase.auth.setSession({ access_token, refresh_token })
  return !error
}

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [linkInvalid, setLinkInvalid] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const readyRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (cancelled) return
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        readyRef.current = true
        setReady(true)
      }
    })

    // The pkce exchange may have already completed by the time this mounts —
    // check for an existing session first, then fall back to manually reading
    // hash tokens (the implicit-flow case) before giving up.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      if (data.session) {
        readyRef.current = true
        setReady(true)
        return
      }
      const gotSession = await trySessionFromHash()
      if (cancelled) return
      if (gotSession) {
        readyRef.current = true
        setReady(true)
        return
      }
      setTimeout(() => { if (!cancelled && !readyRef.current) setLinkInvalid(true) }, 3000)
    })

    return () => { cancelled = true; listener.subscription.unsubscribe() }
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    if (password !== confirm) { setError('Passwords do not match'); return }

    setIsLoading(true)
    try {
      const { error: err } = await supabase.auth.updateUser({ password })
      if (err) { setError(err.message); return }
      setDone(true)
      // Don't navigate into the app directly: this page sets the session
      // manually (setSession/pkce exchange) without the global auth-store ever
      // learning about it - its onAuthStateChange listener doesn't handle
      // SIGNED_IN/PASSWORD_RECOVERY, so ProtectedRoute would see isAuthenticated
      // still false and bounce straight back out. Sign out and send them to a
      // normal sign-in instead, which re-establishes the session the right way.
      await supabase.auth.signOut()
      setTimeout(() => navigate('/auth/signin'), 1800)
    } catch (e: unknown) {
      setError((e as Error)?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (done) {
    return (
      <AuthShell title="Password updated">
        <div className="flex flex-col items-center py-4 text-center">
          <div className="mb-4 grid size-16 place-items-center rounded-full bg-ag-subtle">
            <CheckCircle size={36} className="text-ag-600" />
          </div>
          <p className="max-w-xs text-sm text-ag-body">Your password has been updated. Sign in with your new password to continue…</p>
        </div>
      </AuthShell>
    )
  }

  if (linkInvalid) {
    return (
      <AuthShell title="Link expired or invalid">
        <div className="flex flex-col items-center py-4 text-center">
          <div className="mb-4 grid size-16 place-items-center rounded-full bg-code-coral/10">
            <AlertCircle size={36} className="text-code-coral" />
          </div>
          <p className="max-w-xs text-sm text-ag-body">
            This password reset link has expired or already been used. Request a new one to continue.
          </p>
          <button onClick={() => navigate('/auth/forgot-password')} className={`${authPrimaryBtn} mt-6`}>
            Request New Link
          </button>
        </div>
      </AuthShell>
    )
  }

  if (!ready) {
    return (
      <AuthShell title="Verifying your link…">
        <div className="flex flex-col items-center py-8">
          <Loader2 size={32} className="animate-spin text-ag-600" />
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Set a new password" subtitle="Choose a new password for your account.">
      {error && (
        <div className="mb-4 rounded-xl border border-code-coral/30 bg-code-coral/10 px-4 py-3 text-sm text-ag-ink">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-ag-ink">New Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="At least 6 characters"
            className={authInput}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-ag-ink">Confirm Password</label>
          <input
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            className={authInput}
          />
        </div>
        <button type="submit" disabled={isLoading} className={authPrimaryBtn}>
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : 'Update Password'}
        </button>
      </form>
    </AuthShell>
  )
}

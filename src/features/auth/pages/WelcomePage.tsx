import { useNavigate } from 'react-router-dom'
import { Users, HardHat, BarChart3, Wallet, WifiOff, Clock } from 'lucide-react'
import { HERO_SKY, authPrimaryBtn, authSecondaryBtn } from '../auth-styles'
import { useAuthStore } from '../../../stores/auth-store'

const FEATURES = [
  { icon: BarChart3, text: 'Track daily production & health' },
  { icon: Wallet, text: 'Monitor finances and inventory' },
  { icon: WifiOff, text: 'Works offline, syncs when connected' },
]

export default function WelcomePage() {
  const navigate = useNavigate()
  const sessionExpired = useAuthStore(s => s.sessionExpired)

  return (
    <div className="min-h-dvh overflow-y-auto safe-top safe-bottom" style={HERO_SKY}>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
        {sessionExpired && (
          <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <Clock size={18} className="shrink-0" />
            <span>Your session expired. Please sign in again.</span>
          </div>
        )}
        {/* Branding */}
        <div className="flex flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-3xl bg-ag-600 text-4xl shadow-lg shadow-ag-900/10" aria-hidden>🌾</span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-ag-ink">AgriManagerX</h1>
          <p className="mt-1.5 text-ag-body">Your complete farm operations companion</p>

          <div className="mt-7 w-full max-w-xs space-y-2.5 text-left">
            {FEATURES.map(f => (
              <div key={f.text} className="flex items-center gap-3 rounded-xl border border-ag-border bg-white/70 px-3.5 py-2.5 text-sm text-ag-ink">
                <f.icon size={18} className="shrink-0 text-ag-600" />
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Role sections */}
        <div className="mt-9 space-y-3">
          <div className="rounded-3xl border border-ag-border bg-white/90 p-5 shadow-sm backdrop-blur">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-ag-subtle text-ag-600"><Users size={15} /></span>
              <p className="text-sm font-bold text-ag-ink">Farm Owner</p>
            </div>
            <div className="flex gap-2.5">
              <button onClick={() => navigate('/auth/signin')} className={authPrimaryBtn}>Sign In</button>
              <button onClick={() => navigate('/auth/signup')} className={authSecondaryBtn}>Create Account</button>
            </div>
          </div>

          <div className="flex items-center gap-3 px-2">
            <div className="h-px flex-1 bg-ag-border" />
            <span className="text-xs font-medium text-ag-body">or</span>
            <div className="h-px flex-1 bg-ag-border" />
          </div>

          <div className="rounded-3xl border border-ag-border bg-white/90 p-5 shadow-sm backdrop-blur">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-ag-subtle text-ag-600"><HardHat size={15} /></span>
              <p className="text-sm font-bold text-ag-ink">Farm Worker</p>
            </div>
            <button onClick={() => navigate('/auth/accept-invite')} className={authSecondaryBtn}>Worker Sign In</button>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Globe, Loader2 } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { db } from '@/core/database/db'
import { getCurrencyConfig } from '@/core/config/currencies'
import { nowIso } from '@/shared/types/base'
import { AuthShell } from '@/features/auth/AuthShell'
import { authInput, authPrimaryBtn } from '@/features/auth/auth-styles'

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
  { code: 'DEFAULT', name: 'Other country (USD)' },
]

function SelectCountryScreen({ orgId }: { orgId: string }) {
  const [country, setCountry] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!country) { setError('Please select your country'); return }
    setSaving(true)
    setError(null)
    try {
      const cfg = getCurrencyConfig(country)
      await db.organizations.update(orgId, {
        country,
        currency: cfg.code,
        updatedAt: nowIso(),
        syncStatus: 'pending',
      })
    } catch {
      setError('Failed to save — try again')
      setSaving(false)
    }
  }

  return (
    <AuthShell title="One more thing" subtitle="Select your country so we can set the right currency for your farm.">
      {error && (
        <div className="mb-4 rounded-xl border border-code-coral/30 bg-code-coral/10 px-4 py-3 text-sm text-ag-ink">
          {error}
        </div>
      )}
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ag-ink">
            <Globe size={15} className="text-ag-body" /> Country
          </label>
          <select value={country} onChange={e => setCountry(e.target.value)} className={authInput}>
            <option value="">Select your country…</option>
            {COUNTRIES.map(c => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
          {country && (
            <p className="mt-1 text-xs text-ag-body">
              Currency: <span className="font-medium text-ag-ink">
                {getCurrencyConfig(country).code} ({getCurrencyConfig(country).symbol})
              </span>
            </p>
          )}
        </div>
        <button onClick={handleSave} disabled={saving} className={authPrimaryBtn}>
          {saving ? <Loader2 size={20} className="animate-spin" /> : 'Continue'}
        </button>
      </div>
    </AuthShell>
  )
}

/**
 * Blocks the app for owners whose organization has no country set — a gap
 * from before SignUpPage made country mandatory at signup. Only owners can
 * fix it (ProfilePage's Farm Settings), so non-owners are never blocked by
 * their org's incomplete setup; it resolves once the owner picks one.
 */
export function CountryGate({ children }: { children: ReactNode }) {
  const appUser = useAuthStore(s => s.appUser)
  const isOwner = appUser?.role === 'owner'

  const org = useLiveQuery(
    () => appUser ? db.organizations.get(appUser.organizationId) : undefined,
    [appUser?.organizationId],
  )

  if (isOwner && org && !org.country) {
    return <SelectCountryScreen orgId={org.id} />
  }

  return <>{children}</>
}

import { useState } from 'react'
import { Loader2, Search } from 'lucide-react'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import type { EntitlementTier } from '../../../shared/types/institution'

export function SponsorFarmerForm({ institutionId, cohortId, onDone }: {
  institutionId: string
  cohortId?: string
  onDone: () => void
}) {
  const [email, setEmail]         = useState('')
  const [searching, setSearching] = useState(false)
  const [orgId, setOrgId]         = useState<string | null>(null)
  const [notFound, setNotFound]   = useState(false)
  const [tier, setTier]           = useState<EntitlementTier>('pro')
  const [expiresAt, setExpiresAt] = useState('')
  const [notes, setNotes]         = useState('')
  const [creating, setCreating]   = useState(false)
  const [err, setErr]             = useState<string | null>(null)

  const lookup = async () => {
    if (!email.trim()) return
    setSearching(true)
    setNotFound(false)
    setOrgId(null)
    const { data } = await institutionSupabase.rpc('lookup_organization_id_by_owner_email', { p_email: email.trim() })
    setSearching(false)
    if (data) setOrgId(data as string)
    else setNotFound(true)
  }

  const create = async () => {
    if (!orgId) return
    setCreating(true)
    setErr(null)
    const { error } = await institutionSupabase.rpc('request_sponsored_entitlement', {
      p_institution_id: institutionId,
      p_organization_id: orgId,
      p_tier: tier,
      p_expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      p_notes: notes.trim() || null,
      p_cohort_id: cohortId ?? null,
    })
    setCreating(false)
    if (error) { setErr(error.message); return }
    onDone()
  }

  return (
    <div className="mb-4 p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
      {!orgId ? (
        <>
          <p className="text-xs text-gray-500">
            Look up the farmer by the email address their organization's owner signed up with.
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && void lookup()}
                placeholder="owner@example.com"
                className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white"
                autoFocus
              />
            </div>
            <button onClick={() => void lookup()} disabled={searching || !email.trim()} className="bg-primary-600 text-white text-sm font-semibold px-4 rounded-xl hover:bg-primary-700 disabled:opacity-50 whitespace-nowrap">
              {searching ? '…' : 'Find'}
            </button>
          </div>
          {notFound && (
            <p className="text-sm text-gray-400 text-center py-2">No active farm owner found with that email.</p>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 p-3 bg-primary-50 rounded-xl border border-primary-200">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-primary-900 text-sm">Organization found</p>
              <p className="text-xs text-primary-600">{email.trim()}</p>
            </div>
            <button onClick={() => { setOrgId(null); setEmail('') }} className="text-xs text-gray-400 hover:text-gray-600 font-medium">Change</button>
          </div>

          <div className="flex gap-2">
            {(['pro', 'x'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTier(t)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors uppercase ${
                  tier === t ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-gray-200 text-gray-600'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white" placeholder="Expires (optional)" />
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Notes (optional)" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white" />

          {err && <p className="text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700">{err}</p>}

          <button
            onClick={() => void create()}
            disabled={creating}
            className="w-full bg-primary-600 text-white font-bold py-2.5 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {creating ? <Loader2 size={16} className="animate-spin" /> : 'Send Sponsorship Request'}
          </button>
          <p className="text-xs text-gray-400 text-center">
            The farmer will see this request in their own app and must accept before it activates.
          </p>
        </>
      )}
    </div>
  )
}

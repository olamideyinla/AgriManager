import { useEffect, useState } from 'react'
import { HeartHandshake, Loader2 } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'
import { useSubscriptionStore } from '../../stores/subscription-store'
import type { SponsoredEntitlement } from '../types/institution'

function mapRow(row: Record<string, unknown>): SponsoredEntitlement {
  const inst = row.institutions as { name?: string } | { name?: string }[] | null
  const institutionName = Array.isArray(inst) ? inst[0]?.name : inst?.name
  return {
    id:              row.id as string,
    institutionId:   row.institution_id as string,
    organizationId:  row.organization_id as string,
    tier:            row.tier as SponsoredEntitlement['tier'],
    status:          row.status as SponsoredEntitlement['status'],
    startsAt:        row.starts_at as string,
    expiresAt:       row.expires_at as string | null,
    notes:           row.notes as string | null,
    createdAt:       row.created_at as string,
    updatedAt:       row.updated_at as string,
    institutionName: institutionName ?? null,
    invitedAt:       row.invited_at as string | null,
    inviteExpiresAt: row.invite_expires_at as string | null,
    respondedAt:     row.responded_at as string | null,
  }
}

export function SponsorshipConsentBanner() {
  // Deliberately the RAW app user, not useEffectiveAppUser() — a manager or
  // worker previewing "viewing as owner" must never be able to accept or
  // decline a sponsorship on the real owner's behalf.
  const appUser = useAuthStore(s => s.appUser)
  const loadFromSupabase = useSubscriptionStore(s => s.loadFromSupabase)

  const [invite, setInvite] = useState<SponsoredEntitlement | null>(null)
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState<'accept' | 'decline' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isOwner = appUser?.role === 'owner'
  const organizationId = appUser?.organizationId

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!isOwner || !organizationId) {
        if (!cancelled) setLoading(false)
        return
      }
      const { data } = await supabase
        .from('sponsored_entitlements')
        .select('*, institutions(name)')
        .eq('organization_id', organizationId)
        .eq('status', 'pending_consent')
        .gt('invite_expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (cancelled) return
      setInvite(data ? mapRow(data as Record<string, unknown>) : null)
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [isOwner, organizationId])

  const respond = async (action: 'accept' | 'decline') => {
    if (!invite) return
    setResponding(action)
    setError(null)
    const { error: err } = await supabase.rpc(
      action === 'accept' ? 'accept_sponsored_entitlement' : 'decline_sponsored_entitlement',
      { p_entitlement_id: invite.id }
    )
    setResponding(null)
    if (err) { setError(err.message); return }
    setInvite(null)
    if (action === 'accept' && organizationId) {
      void loadFromSupabase(organizationId)
    }
  }

  if (loading || !invite) return null

  return (
    <div className="rounded-2xl border border-code-green/30 bg-code-green/10 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-code-green/15 text-code-green">
          <HeartHandshake size={18} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ag-ink">
            {invite.institutionName ?? 'An institution'} wants to sponsor your {invite.tier.toUpperCase()} subscription
          </p>
          <p className="mt-0.5 text-xs text-ag-body">
            {invite.expiresAt
              ? `Runs until ${new Date(invite.expiresAt).toLocaleDateString()} if accepted.`
              : 'No end date specified.'}
            {invite.notes ? ` ${invite.notes}` : ''}
          </p>
          {error && <p className="mt-1 text-xs text-code-coral">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => void respond('accept')}
              disabled={responding !== null}
              className="flex items-center gap-1.5 rounded-full bg-code-green px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-code-green/90 disabled:opacity-60"
            >
              {responding === 'accept' ? <Loader2 size={13} className="animate-spin" /> : null}
              Accept
            </button>
            <button
              onClick={() => void respond('decline')}
              disabled={responding !== null}
              className="flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-ag-body border border-ag-border transition-colors hover:bg-ag-subtle disabled:opacity-60"
            >
              {responding === 'decline' ? <Loader2 size={13} className="animate-spin" /> : null}
              Decline
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

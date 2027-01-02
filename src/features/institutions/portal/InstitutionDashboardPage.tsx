import { useEffect, useState } from 'react'
import { Loader2, Copy, Check, ShieldCheck, Clock, XCircle, UserPlus, HeartHandshake, Search } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import type { SponsoredEntitlement, EntitlementTier } from '../../../shared/types/institution'

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map(b => chars[b % chars.length])
    .join('')
}

const VERIFICATION_BADGE: Record<string, { label: string; cls: string; icon: typeof ShieldCheck }> = {
  verified: { label: 'Verified',  cls: 'bg-green-100 text-green-700', icon: ShieldCheck },
  pending:  { label: 'Pending Verification', cls: 'bg-amber-100 text-amber-700', icon: Clock },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-700', icon: XCircle },
}

const ENTITLEMENT_BADGE: Record<string, string> = {
  pending_consent: 'bg-blue-100 text-blue-700',
  active:          'bg-green-100 text-green-700',
  expired:         'bg-gray-100 text-gray-600',
  cancelled:       'bg-gray-100 text-gray-600',
  suspended:       'bg-amber-100 text-amber-700',
  declined:        'bg-red-100 text-red-700',
}

const ENTITLEMENT_LABEL: Record<string, string> = {
  pending_consent: 'Awaiting farmer',
}

function mapEntitlementRow(row: Record<string, unknown>): SponsoredEntitlement {
  const org = row.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name
  return {
    id:             row.id as string,
    institutionId:  row.institution_id as string,
    organizationId: row.organization_id as string,
    tier:           row.tier as SponsoredEntitlement['tier'],
    status:         row.status as SponsoredEntitlement['status'],
    startsAt:       row.starts_at as string,
    expiresAt:      row.expires_at as string | null,
    notes:          row.notes as string | null,
    createdAt:      row.created_at as string,
    updatedAt:      row.updated_at as string,
    organizationName: orgName ?? null,
  }
}

export default function InstitutionDashboardPage() {
  const institution = useInstitutionStore(s => s.institution)
  const membership  = useInstitutionStore(s => s.membership)

  const [entitlements, setEntitlements] = useState<SponsoredEntitlement[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [creatingInvite, setCreatingInvite] = useState(false)
  const [copied, setCopied] = useState(false)
  const [sponsorOpen, setSponsorOpen] = useState(false)

  useEffect(() => {
    if (!institution) return
    void (async () => {
      setLoading(true)
      const { data } = await institutionSupabase
        .from('sponsored_entitlements')
        .select('*, organizations(name)')
        .eq('institution_id', institution.id)
        .order('created_at', { ascending: false })
      setEntitlements((data ?? []).map(r => mapEntitlementRow(r as Record<string, unknown>)))
      setLoading(false)
    })()
  }, [institution, refreshKey])

  const createInvite = async () => {
    if (!institution) return
    setCreatingInvite(true)
    const code = generateInviteCode()
    const { error } = await institutionSupabase.from('institution_invites').insert({
      invite_code: code,
      institution_id: institution.id,
      role: 'staff',
    })
    setCreatingInvite(false)
    if (!error) setInviteCode(code)
  }

  const inviteLink = inviteCode ? `${window.location.origin}/institutions/join?code=${inviteCode}` : null

  const copyLink = () => {
    if (!inviteLink) return
    void navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!institution) return null

  const badge = VERIFICATION_BADGE[institution.verificationStatus]
  const BadgeIcon = badge.icon

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-bold text-gray-900 text-lg">{institution.name}</h1>
            <p className="text-sm text-gray-500">{institution.category ?? 'Institution'} · {institution.country ?? '—'}</p>
          </div>
          <span className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${badge.cls}`}>
            <BadgeIcon size={13} />
            {badge.label}
          </span>
        </div>
        {institution.verificationStatus === 'pending' && (
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
            Our team is reviewing your institution's details. You'll be notified once verified.
          </p>
        )}
      </div>

      {membership?.role === 'owner' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
              <UserPlus size={16} /> Invite Staff
            </h2>
          </div>
          {inviteLink ? (
            <div className="flex items-center gap-2">
              <input readOnly value={inviteLink} className="input-base flex-1 text-xs" />
              <button onClick={copyLink} className="btn-secondary px-3 flex items-center gap-1 text-xs">
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          ) : (
            <button onClick={() => void createInvite()} disabled={creatingInvite} className="btn-primary text-sm flex items-center gap-2">
              {creatingInvite ? <Loader2 size={16} className="animate-spin" /> : 'Generate Invite Link'}
            </button>
          )}
          <p className="mt-2 text-xs text-gray-400">Share this link with a colleague — it expires in 30 days.</p>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-gray-900 text-sm">Sponsored Licences</h2>
          {membership?.role === 'owner' && (
            <button onClick={() => setSponsorOpen(v => !v)} className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
              <HeartHandshake size={14} /> Sponsor a Farmer
            </button>
          )}
        </div>

        {sponsorOpen && (
          <SponsorFarmerForm
            institutionId={institution.id}
            onDone={() => { setSponsorOpen(false); setRefreshKey(k => k + 1) }}
          />
        )}

        {loading ? (
          <div className="py-8 flex justify-center"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
        ) : entitlements.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">
            No sponsored licences yet. Contact our team to start sponsoring farmers.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {entitlements.map(e => (
              <div key={e.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{e.organizationName ?? 'Farmer organization'}</p>
                  <p className="text-xs text-gray-400">
                    {e.tier.toUpperCase()} · Since {new Date(e.startsAt).toLocaleDateString()}
                    {e.expiresAt && ` · Expires ${new Date(e.expiresAt).toLocaleDateString()}`}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${ENTITLEMENT_BADGE[e.status]}`}>
                  {ENTITLEMENT_LABEL[e.status] ?? e.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SponsorFarmerForm({ institutionId, onDone }: { institutionId: string; onDone: () => void }) {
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

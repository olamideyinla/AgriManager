import { useEffect, useState } from 'react'
import { Loader2, Copy, Check, ShieldCheck, Clock, XCircle, UserPlus, HeartHandshake, Skull, Wheat } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import { SponsorFarmerForm } from './SponsorFarmerForm'
import type { SponsoredEntitlement, CohortProductionRow } from '../../../shared/types/institution'

type ProductionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'loaded'; rows: CohortProductionRow[] }
  | { status: 'error'; message: string }

function mapProductionRow(row: Record<string, unknown>): CohortProductionRow {
  return {
    organizationId:     row.organization_id as string,
    organizationName:   row.organization_name as string,
    enterpriseId:       row.enterprise_id as string,
    enterpriseName:     row.enterprise_name as string,
    enterpriseType:     row.enterprise_type as string,
    initialStockCount:  row.initial_stock_count as number,
    currentStockCount:  row.current_stock_count as number,
    mortalityCount:     row.mortality_count == null ? null : Number(row.mortality_count),
    mortalityPct:       row.mortality_pct == null ? null : Number(row.mortality_pct),
    outputLabel:        row.output_label as string | null,
    outputValue:        row.output_value == null ? null : Number(row.output_value),
    outputUnit:         row.output_unit as string | null,
  }
}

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

interface CohortEmbed { name?: string; institution_programmes?: { name?: string } | { name?: string }[] | null }

function mapEntitlementRow(row: Record<string, unknown>): SponsoredEntitlement {
  const org = row.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name
  const cohortRaw = row.institution_cohorts as CohortEmbed | CohortEmbed[] | null
  const cohort = Array.isArray(cohortRaw) ? cohortRaw[0] : cohortRaw
  const programmeRaw = cohort?.institution_programmes
  const programme = Array.isArray(programmeRaw) ? programmeRaw[0] : programmeRaw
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
    cohortId:       row.cohort_id as string | null,
    cohortName:     cohort?.name ?? null,
    programmeName:  programme?.name ?? null,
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
  const [production, setProduction] = useState<ProductionState>({ status: 'idle' })
  const [productionOpen, setProductionOpen] = useState(false)

  useEffect(() => {
    if (!institution) return
    void (async () => {
      setLoading(true)
      const { data } = await institutionSupabase
        .from('sponsored_entitlements')
        .select('*, organizations(name), institution_cohorts(name, institution_programmes(name))')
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

  const toggleProduction = async () => {
    if (!institution) return
    if (productionOpen) { setProductionOpen(false); return }
    setProductionOpen(true)
    if (production.status === 'loaded') return
    setProduction({ status: 'loading' })
    const { data, error } = await institutionSupabase.rpc('field_officer_get_institution_production', { p_institution_id: institution.id })
    if (error) {
      setProduction({ status: 'error', message: error.message })
      return
    }
    setProduction({ status: 'loaded', rows: ((data ?? []) as Record<string, unknown>[]).map(mapProductionRow) })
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
                  {e.cohortName && (
                    <p className="text-xs text-primary-500 truncate">
                      {e.programmeName ? `${e.programmeName} · ` : ''}{e.cohortName}
                    </p>
                  )}
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${ENTITLEMENT_BADGE[e.status]}`}>
                  {ENTITLEMENT_LABEL[e.status] ?? e.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {entitlements.some(e => e.status === 'active') && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-900 text-sm">Farm Performance</h2>
            <button onClick={() => void toggleProduction()} className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-800">
              <Skull size={14} /> {productionOpen ? 'Hide mortality & outputs' : 'View mortality & outputs'}
            </button>
          </div>

          {productionOpen && (() => {
            if (production.status === 'idle' || production.status === 'loading') {
              return <div className="py-8 flex justify-center"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
            }
            if (production.status === 'error') {
              return <p className="text-xs text-red-600 py-2">{production.message}</p>
            }
            if (production.rows.length === 0) {
              return (
                <p className="text-xs text-gray-400 py-2">
                  You don't have data access to any sponsored farms yet — this requires an accepted field-officer assignment per farm.
                </p>
              )
            }
            const byOrg = new Map<string, { name: string; rows: CohortProductionRow[] }>()
            for (const row of production.rows) {
              const entry = byOrg.get(row.organizationId) ?? { name: row.organizationName, rows: [] }
              entry.rows.push(row)
              byOrg.set(row.organizationId, entry)
            }
            return (
              <div className="space-y-3">
                {Array.from(byOrg.entries()).map(([orgId, { name, rows }]) => (
                  <div key={orgId} className="border border-gray-100 rounded-xl overflow-hidden">
                    <p className="text-xs font-semibold text-gray-700 px-3 py-1.5 bg-gray-50">{name}</p>
                    <div className="divide-y divide-gray-50">
                      {rows.map(m => (
                        <div key={m.enterpriseId} className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-gray-800 truncate">{m.enterpriseName}</p>
                            <p className="text-xs text-gray-400 capitalize">{m.enterpriseType.replace('_', ' ')} · {m.currentStockCount} head</p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            {m.mortalityPct !== null && (
                              <p className={`text-sm font-bold ${m.mortalityPct > 5 ? 'text-red-600' : 'text-gray-900'}`}>{m.mortalityPct}% <span className="font-normal text-gray-400">({m.mortalityCount} deaths)</span></p>
                            )}
                            {m.outputLabel !== null && (
                              <p className="text-xs text-gray-500 flex items-center justify-end gap-1"><Wheat size={11} /> {m.outputValue} {m.outputUnit} {m.outputLabel}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}

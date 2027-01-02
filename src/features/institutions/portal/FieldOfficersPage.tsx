import { useEffect, useState } from 'react'
import { Loader2, UserCog, Plus, ShieldOff, Eye, ChevronUp, MapPin, Sprout, Skull, Wheat } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import type { FieldOfficerAssignment, FieldOfficerAssignmentStatus, FarmProductionRow } from '../../../shared/types/institution'

interface StaffOption { userId: string; name: string }
interface OrgOption { id: string; name: string }

interface FarmSummary {
  organizationName: string | null
  organizationCountry: string | null
  activeLocationCount: number
  activeUnitCount: number
  production: FarmProductionRow[]
}

type SummaryState =
  | { status: 'loading' }
  | { status: 'loaded'; data: FarmSummary }
  | { status: 'error'; message: string }

function mapProductionRow(row: Record<string, unknown>): FarmProductionRow {
  return {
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

const STATUS_BADGE: Record<FieldOfficerAssignmentStatus, string> = {
  pending_consent: 'bg-blue-100 text-blue-700',
  active:          'bg-green-100 text-green-700',
  declined:        'bg-red-100 text-red-700',
  revoked:         'bg-gray-100 text-gray-600',
}

function mapAssignmentRow(row: Record<string, unknown>): FieldOfficerAssignment {
  const org = row.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name
  return {
    id:                 row.id as string,
    institutionId:      row.institution_id as string,
    fieldOfficerUserId: row.field_officer_user_id as string,
    organizationId:     row.organization_id as string,
    status:             row.status as FieldOfficerAssignmentStatus,
    invitedAt:          row.invited_at as string,
    inviteExpiresAt:    row.invite_expires_at as string,
    respondedAt:        row.responded_at as string | null,
    notes:              row.notes as string | null,
    createdAt:          row.created_at as string,
    updatedAt:          row.updated_at as string,
    organizationName:   orgName ?? null,
  }
}

export default function FieldOfficersPage() {
  const institution = useInstitutionStore(s => s.institution)
  const membership  = useInstitutionStore(s => s.membership)
  const session     = useInstitutionStore(s => s.session)
  const isOwner = membership?.role === 'owner'
  const myUserId = session?.user.id

  const [assignments, setAssignments] = useState<FieldOfficerAssignment[]>([])
  const [staffById, setStaffById] = useState<Map<string, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [revoking, setRevoking] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [summaries, setSummaries] = useState<Map<string, SummaryState>>(new Map())

  useEffect(() => {
    if (!institution) return
    void (async () => {
      setLoading(true)
      const [assignRes, staffRes] = await Promise.all([
        institutionSupabase
          .from('field_officer_assignments')
          .select('*, organizations(name)')
          .eq('institution_id', institution.id)
          .order('created_at', { ascending: false }),
        institutionSupabase.rpc('institution_list_own_users', { p_institution_id: institution.id }),
      ])
      setAssignments((assignRes.data ?? []).map(r => mapAssignmentRow(r as Record<string, unknown>)))
      const map = new Map<string, string>()
      for (const row of (staffRes.data ?? []) as { user_id: string; full_name: string }[]) {
        map.set(row.user_id, row.full_name)
      }
      setStaffById(map)
      setLoading(false)
    })()
  }, [institution, refreshKey])

  const revoke = async (id: string) => {
    setRevoking(id)
    const { error } = await institutionSupabase.rpc('revoke_field_officer_access', { p_assignment_id: id })
    setRevoking(null)
    if (!error) setRefreshKey(k => k + 1)
  }

  const toggleSummary = async (a: FieldOfficerAssignment) => {
    if (expandedId === a.id) { setExpandedId(null); return }
    setExpandedId(a.id)
    if (summaries.has(a.id)) return
    setSummaries(prev => new Map(prev).set(a.id, { status: 'loading' }))
    const [summaryRes, productionRes] = await Promise.all([
      institutionSupabase.rpc('field_officer_get_farm_summary', { p_organization_id: a.organizationId }),
      institutionSupabase.rpc('field_officer_get_farm_production', { p_organization_id: a.organizationId }),
    ])
    if (summaryRes.error || !summaryRes.data?.[0]) {
      setSummaries(prev => new Map(prev).set(a.id, { status: 'error', message: summaryRes.error?.message ?? 'No summary available' }))
      return
    }
    const row = summaryRes.data[0] as Record<string, unknown>
    setSummaries(prev => new Map(prev).set(a.id, {
      status: 'loaded',
      data: {
        organizationName: row.organization_name as string | null,
        organizationCountry: row.organization_country as string | null,
        activeLocationCount: row.active_location_count as number,
        activeUnitCount: row.active_unit_count as number,
        production: ((productionRes.data ?? []) as Record<string, unknown>[]).map(mapProductionRow),
      },
    }))
  }

  if (!institution) return null

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-gray-900 text-lg">Field Officers</h1>
          <p className="text-sm text-gray-500">Delegate support visits to sponsored farmers, with their consent.</p>
        </div>
        {isOwner && (
          <button onClick={() => setAddOpen(true)} className="btn-primary text-sm flex items-center gap-1.5 flex-shrink-0">
            <Plus size={15} /> Assign
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
      ) : assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
          <UserCog size={36} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium mb-1">No field officers assigned yet</p>
          <p className="text-sm text-gray-400">Assign a staff member to a sponsored farmer to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {assignments.map(a => {
            const isMine = a.status === 'active' && a.fieldOfficerUserId === myUserId
            const isOpen = expandedId === a.id
            const summary = summaries.get(a.id)
            return (
              <div key={a.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                <div className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0">
                    <UserCog size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">
                      {staffById.get(a.fieldOfficerUserId) ?? 'Staff member'} → {a.organizationName ?? 'Farmer organization'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {a.status === 'pending_consent' ? `Requested ${new Date(a.invitedAt).toLocaleDateString()}` : `Since ${new Date(a.createdAt).toLocaleDateString()}`}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${STATUS_BADGE[a.status]}`}>
                    {a.status.replace('_', ' ')}
                  </span>
                  {isMine && (
                    <button
                      onClick={() => void toggleSummary(a)}
                      title="View farm summary"
                      className="text-primary-600 hover:text-primary-700 flex-shrink-0"
                    >
                      {isOpen ? <ChevronUp size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                  {a.status === 'active' && isOwner && (
                    <button
                      onClick={() => void revoke(a.id)}
                      disabled={revoking === a.id}
                      title="Revoke access"
                      className="text-red-500 hover:text-red-700 disabled:opacity-50 flex-shrink-0"
                    >
                      <ShieldOff size={16} />
                    </button>
                  )}
                </div>

                {isOpen && isMine && (
                  <div className="px-4 pb-4 pt-1 border-t border-gray-50">
                    {!summary || summary.status === 'loading' ? (
                      <div className="py-4 flex justify-center"><Loader2 size={16} className="animate-spin text-gray-300" /></div>
                    ) : summary.status === 'error' ? (
                      <p className="text-xs text-red-600 py-2">{summary.message}</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div className="bg-gray-50 rounded-xl p-3">
                          <p className="text-xs text-gray-400 mb-1 flex items-center gap-1"><MapPin size={12} /> Active Locations</p>
                          <p className="text-lg font-bold text-gray-900">{summary.data.activeLocationCount}</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3">
                          <p className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Sprout size={12} /> Active Production Units</p>
                          <p className="text-lg font-bold text-gray-900">{summary.data.activeUnitCount}</p>
                        </div>
                        <p className="col-span-2 text-xs text-gray-400">
                          {summary.data.organizationName ?? 'Farmer organization'}{summary.data.organizationCountry ? ` · ${summary.data.organizationCountry}` : ''} — this view was just logged to the farmer's access history.
                        </p>

                        {summary.data.production.length > 0 && (
                          <div className="col-span-2 mt-1">
                            <p className="text-xs font-semibold text-gray-600 flex items-center gap-1 mb-2"><Skull size={12} /> Mortality &amp; Outputs (last 30 days)</p>
                            <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                              {summary.data.production.map(m => (
                                <div key={m.enterpriseId} className="px-3 py-2 flex items-center justify-between gap-2 bg-white">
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
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {addOpen && institution && (
        <AssignFieldOfficerPanel
          institutionId={institution.id}
          onClose={() => setAddOpen(false)}
          onCreated={() => { setAddOpen(false); setRefreshKey(k => k + 1) }}
        />
      )}
    </div>
  )
}

function AssignFieldOfficerPanel({ institutionId, onClose, onCreated }: {
  institutionId: string
  onClose: () => void
  onCreated: () => void
}) {
  const [staff, setStaff] = useState<StaffOption[]>([])
  const [orgs, setOrgs] = useState<OrgOption[]>([])
  const [staffUserId, setStaffUserId] = useState('')
  const [orgId, setOrgId] = useState('')
  const [notes, setNotes] = useState('')
  const [loadingOptions, setLoadingOptions] = useState(true)
  const [creating, setCreating] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      setLoadingOptions(true)
      const [staffRes, entRes] = await Promise.all([
        institutionSupabase.rpc('institution_list_own_users', { p_institution_id: institutionId }),
        institutionSupabase
          .from('sponsored_entitlements')
          .select('organization_id, organizations(name)')
          .eq('institution_id', institutionId)
          .in('status', ['active', 'pending_consent']),
      ])
      setStaff(((staffRes.data ?? []) as { user_id: string; full_name: string }[]).map(r => ({ userId: r.user_id, name: r.full_name })))

      const seen = new Set<string>()
      const orgOptions: OrgOption[] = []
      for (const row of (entRes.data ?? []) as Record<string, unknown>[]) {
        const id = row.organization_id as string
        if (seen.has(id)) continue
        seen.add(id)
        const org = row.organizations as { name?: string } | { name?: string }[] | null
        const name = Array.isArray(org) ? org[0]?.name : org?.name
        orgOptions.push({ id, name: name ?? 'Farmer organization' })
      }
      setOrgs(orgOptions)
      setLoadingOptions(false)
    })()
  }, [institutionId])

  const create = async () => {
    if (!staffUserId || !orgId) return
    setCreating(true)
    setErr(null)
    const { error } = await institutionSupabase.rpc('request_field_officer_access', {
      p_institution_id: institutionId,
      p_organization_id: orgId,
      p_field_officer_user_id: staffUserId,
      p_notes: notes.trim() || null,
    })
    setCreating(false)
    if (error) { setErr(error.message); return }
    onCreated()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h2 className="font-bold text-gray-900 text-base">Assign Field Officer</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
          {loadingOptions ? (
            <div className="py-8 flex justify-center"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Staff member</label>
                <select value={staffUserId} onChange={e => setStaffUserId(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400">
                  <option value="">Select staff…</option>
                  {staff.map(s => <option key={s.userId} value={s.userId}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Sponsored farmer</label>
                <select value={orgId} onChange={e => setOrgId(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400">
                  <option value="">Select farmer…</option>
                  {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                {orgs.length === 0 && <p className="mt-1 text-xs text-gray-400">No sponsored farmers yet — sponsor one first.</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Notes <span className="text-gray-400">(optional)</span></label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
              </div>

              {err && <p className="text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700">{err}</p>}

              <button
                onClick={() => void create()}
                disabled={creating || !staffUserId || !orgId}
                className="w-full bg-primary-600 text-white font-bold py-3 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
              >
                {creating ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Sending…</> : 'Send Request'}
              </button>
              <p className="text-xs text-gray-400 text-center pb-2">
                The farmer must approve before this officer can view any farm data.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

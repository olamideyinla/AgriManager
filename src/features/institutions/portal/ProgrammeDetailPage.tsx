import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Layers, ChevronDown, ChevronUp, Plus, HeartHandshake } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import { SponsorFarmerForm } from './SponsorFarmerForm'
import type { InstitutionProgramme, InstitutionCohort, ProgrammeStatus, CohortStatus, SponsoredEntitlement } from '../../../shared/types/institution'

const PROGRAMME_STATUSES: ProgrammeStatus[] = ['draft', 'active', 'completed', 'cancelled']

const COHORT_BADGE: Record<CohortStatus, string> = {
  planned:   'bg-gray-100 text-gray-600',
  active:    'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

const ENTITLEMENT_BADGE: Record<string, string> = {
  pending_consent: 'bg-blue-100 text-blue-700',
  active:          'bg-green-100 text-green-700',
  expired:         'bg-gray-100 text-gray-600',
  cancelled:       'bg-gray-100 text-gray-600',
  suspended:       'bg-amber-100 text-amber-700',
  declined:        'bg-red-100 text-red-700',
}

function mapProgrammeRow(row: Record<string, unknown>): InstitutionProgramme {
  return {
    id:            row.id as string,
    institutionId: row.institution_id as string,
    name:          row.name as string,
    description:   row.description as string | null,
    status:        row.status as ProgrammeStatus,
    startDate:     row.start_date as string | null,
    endDate:       row.end_date as string | null,
    createdAt:     row.created_at as string,
    updatedAt:     row.updated_at as string,
  }
}

function mapCohortRow(row: Record<string, unknown>): InstitutionCohort {
  return {
    id:                row.id as string,
    institutionId:     row.institution_id as string,
    programmeId:       row.programme_id as string,
    name:              row.name as string,
    description:       row.description as string | null,
    status:            row.status as CohortStatus,
    targetFarmerCount: row.target_farmer_count as number | null,
    startDate:         row.start_date as string | null,
    endDate:           row.end_date as string | null,
    createdAt:         row.created_at as string,
    updatedAt:         row.updated_at as string,
  }
}

function mapEntitlementRow(row: Record<string, unknown>): SponsoredEntitlement {
  const org = row.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name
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
    organizationName: orgName ?? null,
    cohortId:        row.cohort_id as string | null,
  }
}

export default function ProgrammeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const institution = useInstitutionStore(s => s.institution)
  const membership  = useInstitutionStore(s => s.membership)
  const isOwner = membership?.role === 'owner'

  const [programme, setProgramme] = useState<InstitutionProgramme | null>(null)
  const [cohorts, setCohorts]     = useState<InstitutionCohort[]>([])
  const [entitlements, setEntitlements] = useState<SponsoredEntitlement[]>([])
  const [loading, setLoading]     = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [expanded, setExpanded]   = useState<string | null>(null)
  const [sponsorCohortId, setSponsorCohortId] = useState<string | null>(null)
  const [addCohortOpen, setAddCohortOpen] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const progRes = await institutionSupabase.from('institution_programmes').select('*').eq('id', id).single()
    if (progRes.data) setProgramme(mapProgrammeRow(progRes.data as Record<string, unknown>))

    const cohortRes = await institutionSupabase
      .from('institution_cohorts')
      .select('*')
      .eq('programme_id', id)
      .order('created_at', { ascending: false })
    const cohortRows = (cohortRes.data ?? []).map(r => mapCohortRow(r as Record<string, unknown>))
    setCohorts(cohortRows)

    if (cohortRows.length > 0) {
      const entRes = await institutionSupabase
        .from('sponsored_entitlements')
        .select('*, organizations(name)')
        .in('cohort_id', cohortRows.map(c => c.id))
      setEntitlements((entRes.data ?? []).map(r => mapEntitlementRow(r as Record<string, unknown>)))
    } else {
      setEntitlements([])
    }
    setLoading(false)
  }, [id])

  useEffect(() => { void load() }, [load, refreshKey])

  const updateProgrammeStatus = async (status: ProgrammeStatus) => {
    if (!id || !programme) return
    setUpdatingStatus(true)
    const { error } = await institutionSupabase.from('institution_programmes').update({ status, updated_at: new Date().toISOString() }).eq('id', id)
    if (!error) setProgramme({ ...programme, status })
    setUpdatingStatus(false)
  }

  if (loading && !programme) {
    return <div className="py-16 flex justify-center"><Loader2 size={24} className="animate-spin text-gray-300" /></div>
  }

  if (!programme) {
    return <p className="text-center text-sm text-gray-500 py-16">Programme not found.</p>
  }

  return (
    <div className="space-y-5">
      <button onClick={() => navigate('/institutions/portal/programmes')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ChevronLeft size={16} /> Programmes
      </button>

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-bold text-gray-900 text-lg">{programme.name}</h1>
            {programme.description && <p className="text-sm text-gray-500 mt-1">{programme.description}</p>}
            {(programme.startDate || programme.endDate) && (
              <p className="text-xs text-gray-400 mt-1">
                {programme.startDate ? new Date(programme.startDate).toLocaleDateString() : '—'}
                {' – '}
                {programme.endDate ? new Date(programme.endDate).toLocaleDateString() : 'ongoing'}
              </p>
            )}
          </div>
          {isOwner ? (
            <select
              value={programme.status}
              onChange={e => void updateProgrammeStatus(e.target.value as ProgrammeStatus)}
              disabled={updatingStatus}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-full border border-gray-200 capitalize flex-shrink-0"
            >
              {PROGRAMME_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          ) : (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 capitalize flex-shrink-0">{programme.status}</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-bold text-gray-900 text-sm">Cohorts</h2>
        {isOwner && (
          <button onClick={() => setAddCohortOpen(true)} className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
            <Plus size={14} /> New Cohort
          </button>
        )}
      </div>

      {cohorts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
          <Layers size={32} className="text-gray-200 mx-auto mb-2" />
          <p className="text-sm text-gray-400">No cohorts yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {cohorts.map(c => {
            const cohortEntitlements = entitlements.filter(e => e.cohortId === c.id)
            const counts = cohortEntitlements.reduce<Record<string, number>>((acc, e) => {
              acc[e.status] = (acc[e.status] ?? 0) + 1
              return acc
            }, {})
            const isOpen = expanded === c.id
            return (
              <div key={c.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setExpanded(isOpen ? null : c.id)}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
                    <Layers size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{c.name}</p>
                    <p className="text-xs text-gray-400">
                      {cohortEntitlements.length} sponsored
                      {c.targetFarmerCount ? ` / ${c.targetFarmerCount} target` : ''}
                      {counts.pending_consent ? ` · ${counts.pending_consent} awaiting farmer` : ''}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${COHORT_BADGE[c.status]}`}>{c.status}</span>
                  {isOpen ? <ChevronUp size={16} className="text-gray-300 flex-shrink-0" /> : <ChevronDown size={16} className="text-gray-300 flex-shrink-0" />}
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
                    {c.description && <p className="text-xs text-gray-500">{c.description}</p>}

                    {isOwner && (
                      sponsorCohortId === c.id ? (
                        <SponsorFarmerForm
                          institutionId={programme.institutionId}
                          cohortId={c.id}
                          onDone={() => { setSponsorCohortId(null); setRefreshKey(k => k + 1) }}
                        />
                      ) : (
                        <button
                          onClick={() => setSponsorCohortId(c.id)}
                          className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700"
                        >
                          <HeartHandshake size={14} /> Sponsor into this cohort
                        </button>
                      )
                    )}

                    {cohortEntitlements.length === 0 ? (
                      <p className="text-xs text-gray-400 py-2">No farmers sponsored into this cohort yet.</p>
                    ) : (
                      <div className="divide-y divide-gray-50">
                        {cohortEntitlements.map(e => (
                          <div key={e.id} className="py-2 flex items-center justify-between gap-2">
                            <p className="text-sm text-gray-800 truncate">{e.organizationName ?? 'Farmer organization'}</p>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${ENTITLEMENT_BADGE[e.status]}`}>{e.status.replace('_', ' ')}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {addCohortOpen && institution && (
        <AddCohortPanel
          institutionId={institution.id}
          programmeId={programme.id}
          onClose={() => setAddCohortOpen(false)}
          onCreated={() => { setAddCohortOpen(false); setRefreshKey(k => k + 1) }}
        />
      )}
    </div>
  )
}

function AddCohortPanel({ institutionId, programmeId, onClose, onCreated }: {
  institutionId: string
  programmeId: string
  onClose: () => void
  onCreated: () => void
}) {
  const [name, setName]           = useState('')
  const [description, setDescription] = useState('')
  const [targetCount, setTargetCount] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate]     = useState('')
  const [creating, setCreating]   = useState(false)
  const [err, setErr]             = useState<string | null>(null)

  const create = async () => {
    if (!name.trim()) return
    setCreating(true)
    setErr(null)
    const { error } = await institutionSupabase.from('institution_cohorts').insert({
      institution_id: institutionId,
      programme_id: programmeId,
      name: name.trim(),
      description: description.trim() || null,
      target_farmer_count: targetCount ? Number(targetCount) : null,
      start_date: startDate || null,
      end_date: endDate || null,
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
          <h2 className="font-bold text-gray-900 text-base">New Cohort</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input value={name} onChange={e => setName(e.target.value)} autoFocus placeholder="e.g. Cohort A — Q1 intake" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Description <span className="text-gray-400">(optional)</span></label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Target farmer count <span className="text-gray-400">(optional)</span></label>
            <input type="number" min="0" value={targetCount} onChange={e => setTargetCount(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Start <span className="text-gray-400">(optional)</span></label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">End <span className="text-gray-400">(optional)</span></label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
            </div>
          </div>

          {err && <p className="text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700">{err}</p>}

          <button
            onClick={() => void create()}
            disabled={creating || !name.trim()}
            className="w-full bg-primary-600 text-white font-bold py-3 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {creating ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : 'Create Cohort'}
          </button>
        </div>
      </div>
    </div>
  )
}

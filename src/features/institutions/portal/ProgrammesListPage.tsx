import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, FolderKanban, ChevronRight, Plus } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import type { InstitutionProgramme, ProgrammeStatus } from '../../../shared/types/institution'

const STATUS_BADGE: Record<ProgrammeStatus, string> = {
  draft:     'bg-gray-100 text-gray-600',
  active:    'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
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

export default function ProgrammesListPage() {
  const navigate = useNavigate()
  const institution = useInstitutionStore(s => s.institution)
  const membership  = useInstitutionStore(s => s.membership)

  const [programmes, setProgrammes] = useState<InstitutionProgramme[]>([])
  const [cohortCounts, setCohortCounts] = useState<Map<string, number>>(new Map())
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    if (!institution) return
    void (async () => {
      setLoading(true)
      const [progRes, cohortRes] = await Promise.all([
        institutionSupabase
          .from('institution_programmes')
          .select('*')
          .eq('institution_id', institution.id)
          .order('created_at', { ascending: false }),
        institutionSupabase
          .from('institution_cohorts')
          .select('programme_id')
          .eq('institution_id', institution.id),
      ])
      setProgrammes((progRes.data ?? []).map(r => mapProgrammeRow(r as Record<string, unknown>)))
      const counts = new Map<string, number>()
      for (const row of (cohortRes.data ?? []) as { programme_id: string }[]) {
        counts.set(row.programme_id, (counts.get(row.programme_id) ?? 0) + 1)
      }
      setCohortCounts(counts)
      setLoading(false)
    })()
  }, [institution, refreshKey])

  if (!institution) return null

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-gray-900 text-lg">Programmes</h1>
          <p className="text-sm text-gray-500">Group your sponsorships into initiatives and cohorts.</p>
        </div>
        {membership?.role === 'owner' && (
          <button onClick={() => setAddOpen(true)} className="btn-primary text-sm flex items-center gap-1.5 flex-shrink-0">
            <Plus size={15} /> New
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
      ) : programmes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
          <FolderKanban size={36} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium mb-1">No programmes yet</p>
          <p className="text-sm text-gray-400">Create one to start organizing your sponsorships into cohorts.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {programmes.map(p => (
            <div
              key={p.id}
              onClick={() => navigate(`/institutions/portal/programmes/${p.id}`)}
              className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
            >
              <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0">
                <FolderKanban size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm truncate">{p.name}</p>
                <p className="text-xs text-gray-400">
                  {cohortCounts.get(p.id) ?? 0} cohort{(cohortCounts.get(p.id) ?? 0) === 1 ? '' : 's'}
                  {p.startDate && ` · Starts ${new Date(p.startDate).toLocaleDateString()}`}
                </p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${STATUS_BADGE[p.status]}`}>
                {p.status}
              </span>
              <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
            </div>
          ))}
        </div>
      )}

      {addOpen && institution && (
        <AddProgrammePanel
          institutionId={institution.id}
          onClose={() => setAddOpen(false)}
          onCreated={() => { setAddOpen(false); setRefreshKey(k => k + 1) }}
        />
      )}
    </div>
  )
}

function AddProgrammePanel({ institutionId, onClose, onCreated }: {
  institutionId: string
  onClose: () => void
  onCreated: () => void
}) {
  const [name, setName]           = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate]     = useState('')
  const [creating, setCreating]   = useState(false)
  const [err, setErr]             = useState<string | null>(null)

  const create = async () => {
    if (!name.trim()) return
    setCreating(true)
    setErr(null)
    const { error } = await institutionSupabase.from('institution_programmes').insert({
      institution_id: institutionId,
      name: name.trim(),
      description: description.trim() || null,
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
          <h2 className="font-bold text-gray-900 text-base">New Programme</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input value={name} onChange={e => setName(e.target.value)} autoFocus placeholder="e.g. 2027 Smallholder Rice Support" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Description <span className="text-gray-400">(optional)</span></label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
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
            {creating ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : 'Create Programme'}
          </button>
        </div>
      </div>
    </div>
  )
}

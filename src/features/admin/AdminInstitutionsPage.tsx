/**
 * AdminInstitutionsPage — verify institutional sponsor accounts (NGOs/
 * agencies that sponsor farmer Pro licences). A separate admin area from the
 * Partner programme — institutions sponsor farmers directly, they don't earn
 * referral commissions, so this intentionally doesn't share the Partners tab
 * bar.
 */

import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, LogOut, Building2, ShieldCheck, Clock, XCircle, ChevronRight, Plus } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'
import { useAdminAuditLog } from '../../core/database/hooks/useAdminAuditLog'
import type { InstitutionVerificationStatus, InstitutionAccountStatus } from '../../shared/types/institution'

interface InstitutionRow {
  id: string
  name: string
  category: string | null
  country: string | null
  website: string | null
  contact_name: string | null
  contact_email: string | null
  contact_phone: string | null
  verification_status: InstitutionVerificationStatus
  account_status: InstitutionAccountStatus
  created_at: string
}

const VERIFICATION_COLORS: Record<InstitutionVerificationStatus, string> = {
  pending:  'bg-amber-100 text-amber-700',
  verified: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

const FILTERS: { label: string; value: InstitutionVerificationStatus | 'all' | 'suspended' }[] = [
  { label: 'All',       value: 'all' },
  { label: 'Pending',   value: 'pending' },
  { label: 'Verified',  value: 'verified' },
  { label: 'Rejected',  value: 'rejected' },
  { label: 'Suspended', value: 'suspended' },
]

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'today'
  if (days === 1) return '1d ago'
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

export default function AdminInstitutionsPage() {
  const navigate = useNavigate()
  const signOut  = useAuthStore(s => s.signOut)
  const { logAdminAction } = useAdminAuditLog()

  const [institutions, setInstitutions] = useState<InstitutionRow[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [filter, setFilter]       = useState<InstitutionVerificationStatus | 'all' | 'suspended'>('all')
  const [refreshKey, setRefreshKey] = useState(0)
  const [updating, setUpdating]   = useState<string | null>(null)
  const [addOpen, setAddOpen]     = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    supabase
      .from('institutions')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (cancelled) return
        if (err) { setError(err.message); setLoading(false); return }
        setInstitutions((data as InstitutionRow[]) ?? [])
        setLoading(false)
      })

    return () => { cancelled = true }
  }, [refreshKey])

  const stats = useMemo(() => ({
    total:     institutions.length,
    pending:   institutions.filter(i => i.verification_status === 'pending').length,
    verified:  institutions.filter(i => i.verification_status === 'verified').length,
    suspended: institutions.filter(i => i.account_status === 'suspended').length,
  }), [institutions])

  const displayed = useMemo(() => {
    if (filter === 'all') return institutions
    if (filter === 'suspended') return institutions.filter(i => i.account_status === 'suspended')
    return institutions.filter(i => i.verification_status === filter)
  }, [institutions, filter])

  const updateVerification = async (id: string, status: InstitutionVerificationStatus) => {
    setUpdating(id)
    const name = institutions.find(i => i.id === id)?.name ?? id
    const { error: err } = await supabase
      .from('institutions')
      .update({ verification_status: status, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (!err) {
      setInstitutions(prev => prev.map(i => i.id === id ? { ...i, verification_status: status } : i))
      await logAdminAction('institutions', id, 'status_change', `Marked ${name} as ${status}`)
    }
    setUpdating(null)
  }

  const toggleSuspend = async (id: string, next: InstitutionAccountStatus) => {
    setUpdating(id)
    const name = institutions.find(i => i.id === id)?.name ?? id
    const { error: err } = await supabase
      .from('institutions')
      .update({ account_status: next, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (!err) {
      setInstitutions(prev => prev.map(i => i.id === id ? { ...i, account_status: next } : i))
      await logAdminAction('institutions', id, 'status_change', `${next === 'suspended' ? 'Suspended' : 'Reinstated'} ${name}`)
    }
    setUpdating(null)
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white text-sm">← Admin</button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg">Institutions</h1>
            <p className="text-xs text-primary-200">Sponsored farmer licences</p>
          </div>
          <button onClick={() => setAddOpen(true)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Add institution">
            <Plus size={16} />
          </button>
          <button onClick={() => setRefreshKey(k => k + 1)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Refresh">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => void signOut()} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Sign out">
            <LogOut size={16} />
          </button>
        </div>

        <div className="max-w-3xl mx-auto flex gap-0 -mb-px overflow-x-auto scrollbar-hide">
          <button onClick={() => navigate('/admin')}                 className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Contacts</button>
          <button onClick={() => navigate('/admin/users')}           className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Users</button>
          <button onClick={() => navigate('/admin/partners')}        className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Partners</button>
          <button onClick={() => navigate('/admin/performance')}     className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Performance</button>
          <button onClick={() => navigate('/admin/user-referrals')}  className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Referrals</button>
          <button onClick={() => navigate('/admin/partner-enquiries')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Enquiries</button>
          <button onClick={() => navigate('/admin/partner-agreements')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Agreements</button>
          <div className="px-4 py-2.5 text-sm font-semibold border-b-2 border-white text-white whitespace-nowrap">Institutions</div>
          <button onClick={() => navigate('/admin/audit-log')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Audit Log</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total',     value: stats.total,     icon: <Building2 size={15} /> },
            { label: 'Pending',   value: stats.pending,   icon: <Clock size={15} /> },
            { label: 'Verified',  value: stats.verified,  icon: <ShieldCheck size={15} /> },
            { label: 'Suspended', value: stats.suspended, icon: <XCircle size={15} /> },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
              <div className="text-primary-600 flex justify-center mb-1">{s.icon}</div>
              <p className="text-xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filter === f.value ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="text-center py-16">
            <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading institutions…</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
            <p className="text-sm text-red-700 font-medium mb-2">Could not load institutions</p>
            <p className="text-xs text-red-500 mb-3">{error}</p>
            <button onClick={() => setRefreshKey(k => k + 1)} className="text-sm text-primary-600 font-semibold hover:underline">Try again</button>
          </div>
        )}

        {!loading && !error && displayed.length === 0 && (
          <div className="text-center py-16">
            <Building2 size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No institutions found</p>
          </div>
        )}

        {!loading && !error && displayed.length > 0 && (
          <div className="space-y-2">
            {displayed.map(i => (
              <div key={i.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                <div
                  className="px-4 py-3.5 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => navigate(`/admin/institutions/${i.id}`)}
                >
                  <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0">
                    <Building2 size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{i.name}</p>
                    <p className="text-xs text-gray-400 truncate">
                      {i.category ?? '—'} · {i.country ?? '—'} · {timeAgo(i.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {i.account_status === 'suspended' && (
                      <span className="text-xs bg-gray-800 text-white px-2 py-0.5 rounded-full font-bold">Suspended</span>
                    )}
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${VERIFICATION_COLORS[i.verification_status]}`}>
                      {i.verification_status}
                    </span>
                    <ChevronRight size={14} className="text-gray-400" />
                  </div>
                </div>

                {i.verification_status === 'pending' && (
                  <div className="px-4 pb-3.5 flex gap-2">
                    <button
                      onClick={e => { e.stopPropagation(); void updateVerification(i.id, 'verified') }}
                      disabled={updating === i.id}
                      className="flex-1 bg-green-600 text-white text-xs font-semibold py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60"
                    >
                      Verify
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); void updateVerification(i.id, 'rejected') }}
                      disabled={updating === i.id}
                      className="flex-1 bg-gray-100 text-gray-700 text-xs font-semibold py-2 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {i.verification_status === 'verified' && (
                  <div className="px-4 pb-3.5">
                    <button
                      onClick={e => { e.stopPropagation(); void toggleSuspend(i.id, i.account_status === 'suspended' ? 'active' : 'suspended') }}
                      disabled={updating === i.id}
                      className={`text-xs font-medium hover:underline disabled:opacity-60 ${i.account_status === 'suspended' ? 'text-green-600' : 'text-orange-600'}`}
                    >
                      {i.account_status === 'suspended' ? 'Reinstate institution' : 'Suspend institution'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {addOpen && (
        <AddInstitutionPanel
          onClose={() => setAddOpen(false)}
          onCreated={() => { setAddOpen(false); setRefreshKey(k => k + 1) }}
        />
      )}
    </div>
  )
}

function AddInstitutionPanel({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { logAdminAction } = useAdminAuditLog()
  const [name, setName]             = useState('')
  const [category, setCategory]     = useState('')
  const [country, setCountry]       = useState('')
  const [website, setWebsite]       = useState('')
  const [contactName, setContactName]   = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [creating, setCreating]     = useState(false)
  const [err, setErr]               = useState<string | null>(null)

  const create = async () => {
    if (!name.trim()) return
    setCreating(true)
    setErr(null)

    const { data, error } = await supabase
      .from('institutions')
      .insert({
        name: name.trim(),
        category: category.trim() || null,
        country: country.trim() || null,
        website: website.trim() || null,
        contact_name: contactName.trim() || null,
        contact_email: contactEmail.trim() || null,
        contact_phone: contactPhone.trim() || null,
      })
      .select('id')
      .single()

    if (error || !data) {
      setErr(error?.message ?? 'Failed to create institution')
      setCreating(false)
      return
    }

    await logAdminAction('institutions', (data as { id: string }).id, 'create', `Added institution ${name.trim()}`)
    onCreated()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h2 className="font-bold text-gray-900 text-base">Add Institution</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
            <input value={name} onChange={e => setName(e.target.value)} autoFocus placeholder="e.g. Green Futures Foundation" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Category</label>
            <input value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. NGO, Government Agency" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Country</label>
            <input value={country} onChange={e => setCountry(e.target.value)} placeholder="e.g. Nigeria" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Website</label>
            <input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://…" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Name</label>
            <input value={contactName} onChange={e => setContactName(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Email</label>
            <input value={contactEmail} onChange={e => setContactEmail(e.target.value)} type="email" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Phone</label>
            <input value={contactPhone} onChange={e => setContactPhone(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
          </div>

          {err && <p className="text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700">{err}</p>}

          <button
            onClick={() => void create()}
            disabled={creating || !name.trim()}
            className="w-full bg-primary-600 text-white font-bold py-3 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {creating ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : 'Create Institution'}
          </button>
          <p className="text-xs text-gray-400 text-center pb-2">
            Starts as Pending Verification. You can invite the institution's first owner from its detail page.
          </p>
        </div>
      </div>
    </div>
  )
}

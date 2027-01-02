/**
 * AdminPartnerAgreementsPage — negotiated Institutional/Strategic agreements.
 * Purely admin-side record-keeping; never touches the standard partners/
 * partner_commissions pipeline (these terms are individually negotiated).
 */

import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, LogOut, Plus, FileText, Landmark, Globe2, Download } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'
import { arrayToCsv, downloadCsv } from '../../core/services/export-csv'
import type { AgreementStatus, EnquiryCategory } from '../../shared/types/partner'

interface AgreementRow {
  id: string
  category: EnquiryCategory
  organisation_name: string
  country: string
  status: AgreementStatus
  start_date: string | null
  end_date: string | null
  created_at: string
}

const STATUS_COLORS: Record<AgreementStatus, string> = {
  draft:             'bg-gray-100 text-gray-600',
  negotiating:       'bg-amber-100 text-amber-700',
  awaiting_approval: 'bg-blue-100 text-blue-700',
  active:            'bg-green-100 text-green-700',
  expired:           'bg-orange-100 text-orange-700',
  suspended:         'bg-red-100 text-red-700',
  terminated:        'bg-gray-200 text-gray-700',
}

const STATUS_FILTERS: { label: string; value: AgreementStatus | 'all' }[] = [
  { label: 'All',               value: 'all' },
  { label: 'Draft',             value: 'draft' },
  { label: 'Negotiating',       value: 'negotiating' },
  { label: 'Awaiting Approval', value: 'awaiting_approval' },
  { label: 'Active',            value: 'active' },
  { label: 'Expired',           value: 'expired' },
  { label: 'Suspended',         value: 'suspended' },
  { label: 'Terminated',        value: 'terminated' },
]

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'today'
  if (days === 1) return '1d ago'
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

export default function AdminPartnerAgreementsPage() {
  const navigate = useNavigate()
  const signOut  = useAuthStore(s => s.signOut)

  const [agreements, setAgreements] = useState<AgreementRow[]>([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<AgreementStatus | 'all'>('all')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)
      const { data, error: err } = await supabase
        .from('partner_agreements')
        .select('id, category, organisation_name, country, status, start_date, end_date, created_at')
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (err) { setError(err.message); setLoading(false); return }
      setAgreements((data as AgreementRow[]) ?? [])
      setLoading(false)
    }
    void load()

    return () => { cancelled = true }
  }, [refreshKey])

  const stats = useMemo(() => ({
    total:  agreements.length,
    active: agreements.filter(a => a.status === 'active').length,
    draft:  agreements.filter(a => a.status === 'draft' || a.status === 'negotiating').length,
  }), [agreements])

  const displayed = useMemo(() => {
    if (statusFilter === 'all') return agreements
    return agreements.filter(a => a.status === statusFilter)
  }, [agreements, statusFilter])

  const exportCsv = () => {
    const headers = ['Organisation', 'Category', 'Country', 'Status', 'Start Date', 'End Date', 'Created At']
    const rows = displayed.map(a => [a.organisation_name, a.category, a.country, a.status, a.start_date ?? '', a.end_date ?? '', a.created_at])
    downloadCsv(`partner-agreements-${new Date().toISOString().split('T')[0]}.csv`, arrayToCsv(headers, rows))
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white text-sm">← Admin</button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg">Partner Agreements</h1>
            <p className="text-xs text-primary-200">Negotiated Institutional & Strategic terms</p>
          </div>
          <button onClick={() => navigate('/admin/partner-agreements/new')} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="New agreement">
            <Plus size={16} />
          </button>
          <button onClick={exportCsv} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Export CSV">
            <Download size={16} />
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
          <div className="px-4 py-2.5 text-sm font-semibold border-b-2 border-white text-white whitespace-nowrap">Agreements</div>
          <button onClick={() => navigate('/admin/institutions')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Institutions</button>
          <button onClick={() => navigate('/admin/audit-log')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Audit Log</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total',  value: stats.total,  icon: <FileText size={15} /> },
            { label: 'Active', value: stats.active, icon: <Globe2 size={15} /> },
            { label: 'In Progress', value: stats.draft, icon: <Landmark size={15} /> },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
              <div className="text-primary-600 flex justify-center mb-1">{s.icon}</div>
              <p className="text-xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors capitalize ${
                statusFilter === f.value ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="text-center py-16">
            <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading agreements…</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
            <p className="text-sm text-red-700 font-medium mb-2">Could not load agreements</p>
            <p className="text-xs text-red-500 mb-3">{error}</p>
            <button onClick={() => setRefreshKey(k => k + 1)} className="text-sm text-primary-600 font-semibold hover:underline">Try again</button>
          </div>
        )}

        {!loading && !error && displayed.length === 0 && (
          <div className="text-center py-16">
            <FileText size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium mb-3">No agreements found</p>
            <button onClick={() => navigate('/admin/partner-agreements/new')} className="text-sm text-primary-600 font-semibold hover:underline">
              Create the first one
            </button>
          </div>
        )}

        {!loading && !error && displayed.length > 0 && (
          <div className="space-y-2">
            {displayed.map(a => (
              <div
                key={a.id}
                onClick={() => navigate(`/admin/partner-agreements/${a.id}`)}
                className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden px-4 py-3.5 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0">
                  {a.category === 'institutional' ? <Landmark size={16} /> : <Globe2 size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">{a.organisation_name}</p>
                  <p className="text-xs text-gray-400 truncate">{a.country} · {timeAgo(a.created_at)}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize flex-shrink-0 ${STATUS_COLORS[a.status]}`}>
                  {a.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

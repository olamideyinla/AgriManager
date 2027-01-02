/**
 * AdminPartnerEnquiriesPage — Institutional/Strategic partnership enquiries.
 *
 * These orgs are never routed through the standard partners/commission
 * pipeline (individually negotiated terms) — this is just intake visibility
 * so enquiries don't vanish into an unseen table. Full agreement-lifecycle
 * management (draft/negotiating/active/expired workflow) is a later phase.
 */

import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, LogOut, Landmark, Globe2, Clock, CheckCircle2, Download } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'
import { useAdminAuditLog } from '../../core/database/hooks/useAdminAuditLog'
import { arrayToCsv, downloadCsv } from '../../core/services/export-csv'
import type { EnquiryCategory, EnquiryStatus } from '../../shared/types/partner'

interface EnquiryRow {
  id: string
  category: EnquiryCategory
  organisation_name: string
  organisation_type: string | null
  country: string
  website: string | null
  contact_name: string
  contact_position: string | null
  email: string
  phone: string | null
  network_size: string | null
  proposed_partnership: string
  expected_scale: string | null
  integration_requirements: string | null
  distribution_opportunities: string | null
  commercial_objectives: string | null
  status: EnquiryStatus
  created_at: string
}

const STATUS_COLORS: Record<EnquiryStatus, string> = {
  new:       'bg-amber-100 text-amber-700',
  contacted: 'bg-blue-100 text-blue-700',
  closed:    'bg-gray-100 text-gray-600',
}

const CATEGORY_FILTERS: { label: string; value: EnquiryCategory | 'all' }[] = [
  { label: 'All',            value: 'all' },
  { label: 'Institutional',  value: 'institutional' },
  { label: 'Strategic',      value: 'strategic' },
]

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'today'
  if (days === 1) return '1d ago'
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

export default function AdminPartnerEnquiriesPage() {
  const navigate = useNavigate()
  const signOut  = useAuthStore(s => s.signOut)
  const { logAdminAction } = useAdminAuditLog()

  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<EnquiryCategory | 'all'>('all')
  const [refreshKey, setRefreshKey] = useState(0)
  const [updating, setUpdating]   = useState<string | null>(null)
  const [expanded, setExpanded]   = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)
      const { data, error: err } = await supabase
        .from('partner_enquiries')
        .select('*')
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (err) { setError(err.message); setLoading(false); return }
      setEnquiries((data as EnquiryRow[]) ?? [])
      setLoading(false)
    }
    void load()

    return () => { cancelled = true }
  }, [refreshKey])

  const stats = useMemo(() => ({
    total:      enquiries.length,
    new:        enquiries.filter(e => e.status === 'new').length,
    contacted:  enquiries.filter(e => e.status === 'contacted').length,
  }), [enquiries])

  const displayed = useMemo(() => {
    if (categoryFilter === 'all') return enquiries
    return enquiries.filter(e => e.category === categoryFilter)
  }, [enquiries, categoryFilter])

  const updateStatus = async (id: string, status: EnquiryStatus) => {
    setUpdating(id)
    const orgName = enquiries.find(e => e.id === id)?.organisation_name ?? id
    const { error: err } = await supabase
      .from('partner_enquiries')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (!err) {
      setEnquiries(prev => prev.map(e => e.id === id ? { ...e, status } : e))
      await logAdminAction('partner_enquiries', id, 'status_change', `Marked enquiry from ${orgName} as ${status}`)
    }
    setUpdating(null)
  }

  const exportCsv = () => {
    const headers = ['Organisation', 'Category', 'Type', 'Country', 'Contact', 'Email', 'Phone', 'Status', 'Created At']
    const rows = displayed.map(e => [
      e.organisation_name, e.category, e.organisation_type ?? '', e.country,
      e.contact_name, e.email, e.phone ?? '', e.status, e.created_at,
    ])
    downloadCsv(`partner-enquiries-${new Date().toISOString().split('T')[0]}.csv`, arrayToCsv(headers, rows))
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Header */}
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white text-sm">
            ← Admin
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg">Partner Enquiries</h1>
            <p className="text-xs text-primary-200">Institutional & Strategic partnership intake</p>
          </div>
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

        {/* Tab nav */}
        <div className="max-w-3xl mx-auto flex gap-0 -mb-px overflow-x-auto scrollbar-hide">
          <button onClick={() => navigate('/admin')}                 className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Contacts</button>
          <button onClick={() => navigate('/admin/users')}           className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Users</button>
          <button onClick={() => navigate('/admin/partners')}        className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Partners</button>
          <button onClick={() => navigate('/admin/performance')}     className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Performance</button>
          <button onClick={() => navigate('/admin/user-referrals')}  className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Referrals</button>
          <div className="px-4 py-2.5 text-sm font-semibold border-b-2 border-white text-white whitespace-nowrap">Enquiries</div>
          <button onClick={() => navigate('/admin/partner-agreements')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Agreements</button>
          <button onClick={() => navigate('/admin/institutions')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Institutions</button>
          <button onClick={() => navigate('/admin/audit-log')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Audit Log</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total',     value: stats.total,     icon: <Globe2 size={15} /> },
            { label: 'New',       value: stats.new,       icon: <Clock size={15} /> },
            { label: 'Contacted', value: stats.contacted, icon: <CheckCircle2 size={15} /> },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
              <div className="text-primary-600 flex justify-center mb-1">{s.icon}</div>
              <p className="text-xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setCategoryFilter(f.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                categoryFilter === f.value ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="text-center py-16">
            <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading enquiries…</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
            <p className="text-sm text-red-700 font-medium mb-2">Could not load enquiries</p>
            <p className="text-xs text-red-500 mb-3">{error}</p>
            <button onClick={() => setRefreshKey(k => k + 1)} className="text-sm text-primary-600 font-semibold hover:underline">Try again</button>
          </div>
        )}

        {!loading && !error && displayed.length === 0 && (
          <div className="text-center py-16">
            <Landmark size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No enquiries found</p>
          </div>
        )}

        {!loading && !error && displayed.length > 0 && (
          <div className="space-y-2">
            {displayed.map(e => {
              const isOpen = expanded === e.id
              return (
                <div key={e.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                  <div
                    className="px-4 py-3.5 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => setExpanded(isOpen ? null : e.id)}
                  >
                    <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0">
                      {e.category === 'institutional' ? <Landmark size={16} /> : <Globe2 size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 text-sm truncate">{e.organisation_name}</p>
                      <p className="text-xs text-gray-400 truncate">
                        {e.country} · {e.contact_name} · {timeAgo(e.created_at)}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[e.status]}`}>
                      {e.status}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="px-4 pb-4 space-y-2 text-sm border-t border-gray-50 pt-3">
                      <p><span className="text-gray-400">Category:</span> <span className="capitalize">{e.category}</span>{e.organisation_type ? ` · ${e.organisation_type}` : ''}</p>
                      <p><span className="text-gray-400">Contact:</span> {e.contact_name}{e.contact_position ? ` (${e.contact_position})` : ''} · {e.email}{e.phone ? ` · ${e.phone}` : ''}</p>
                      {e.website && <p><span className="text-gray-400">Website:</span> {e.website}</p>}
                      {e.network_size && <p><span className="text-gray-400">Network size:</span> {e.network_size}</p>}
                      <p><span className="text-gray-400">Proposed partnership:</span> {e.proposed_partnership}</p>
                      {e.expected_scale && <p><span className="text-gray-400">Expected scale:</span> {e.expected_scale}</p>}
                      {e.integration_requirements && <p><span className="text-gray-400">Integration needs:</span> {e.integration_requirements}</p>}
                      {e.distribution_opportunities && <p><span className="text-gray-400">Distribution opportunities:</span> {e.distribution_opportunities}</p>}
                      {e.commercial_objectives && <p><span className="text-gray-400">Commercial objectives:</span> {e.commercial_objectives}</p>}

                      <div className="flex flex-wrap gap-2 pt-2">
                        {(['new', 'contacted', 'closed'] as EnquiryStatus[]).map(s => (
                          <button
                            key={s}
                            onClick={() => void updateStatus(e.id, s)}
                            disabled={updating === e.id || e.status === s}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize transition-colors disabled:opacity-40 ${
                              e.status === s ? STATUS_COLORS[s] : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            Mark {s}
                          </button>
                        ))}
                        <button
                          onClick={() => navigate(`/admin/partner-agreements/new?fromEnquiry=${e.id}`)}
                          className="text-xs font-semibold px-3 py-1.5 rounded-full bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors"
                        >
                          Convert to Agreement →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

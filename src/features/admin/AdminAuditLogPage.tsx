/**
 * AdminAuditLogPage — read-only trail of admin-initiated mutations across
 * the partner program. Append-only at the DB level (no UPDATE/DELETE RLS
 * policy) — this page never needs to write, only display.
 */

import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, LogOut, ScrollText } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'

interface AuditLogRow {
  id: string
  admin_email: string | null
  action: string
  table_name: string
  record_id: string | null
  summary: string
  created_at: string
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function AdminAuditLogPage() {
  const navigate = useNavigate()
  const signOut  = useAuthStore(s => s.signOut)

  const [logs, setLogs]       = useState<AuditLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)
  const [tableFilter, setTableFilter] = useState('all')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)
      const { data, error: err } = await supabase
        .from('admin_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
      if (cancelled) return
      if (err) { setError(err.message); setLoading(false); return }
      setLogs((data as AuditLogRow[]) ?? [])
      setLoading(false)
    }
    void load()

    return () => { cancelled = true }
  }, [refreshKey])

  const tables = useMemo(() => Array.from(new Set(logs.map(l => l.table_name))).sort(), [logs])

  const displayed = useMemo(() => {
    if (tableFilter === 'all') return logs
    return logs.filter(l => l.table_name === tableFilter)
  }, [logs, tableFilter])

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white text-sm">← Admin</button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg">Audit Log</h1>
            <p className="text-xs text-primary-200">Last 200 admin actions across the partner program</p>
          </div>
          <button onClick={() => setRefreshKey(k => k + 1)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Refresh">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => void signOut()} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Sign out">
            <LogOut size={16} />
          </button>
        </div>

        <div className="max-w-3xl mx-auto flex gap-0 -mb-px overflow-x-auto scrollbar-hide">
          <button onClick={() => navigate('/admin')}                   className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Contacts</button>
          <button onClick={() => navigate('/admin/users')}             className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Users</button>
          <button onClick={() => navigate('/admin/partners')}          className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Partners</button>
          <button onClick={() => navigate('/admin/performance')}       className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Performance</button>
          <button onClick={() => navigate('/admin/user-referrals')}    className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Referrals</button>
          <button onClick={() => navigate('/admin/partner-enquiries')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Enquiries</button>
          <button onClick={() => navigate('/admin/partner-agreements')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Agreements</button>
          <button onClick={() => navigate('/admin/institutions')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Institutions</button>
          <div className="px-4 py-2.5 text-sm font-semibold border-b-2 border-white text-white whitespace-nowrap">Audit Log</div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTableFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${tableFilter === 'all' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
          >
            All
          </button>
          {tables.map(t => (
            <button
              key={t}
              onClick={() => setTableFilter(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${tableFilter === t ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading && (
          <div className="text-center py-16">
            <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading audit log…</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
            <p className="text-sm text-red-700 font-medium mb-2">Could not load audit log</p>
            <p className="text-xs text-red-500 mb-3">{error}</p>
            <button onClick={() => setRefreshKey(k => k + 1)} className="text-sm text-primary-600 font-semibold hover:underline">Try again</button>
          </div>
        )}

        {!loading && !error && displayed.length === 0 && (
          <div className="text-center py-16">
            <ScrollText size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No actions logged yet</p>
          </div>
        )}

        {!loading && !error && displayed.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm divide-y divide-gray-50">
            {displayed.map(l => (
              <div key={l.id} className="px-4 py-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
                  <ScrollText size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800">{l.summary}</p>
                  <p className="text-xs text-gray-400">{l.admin_email ?? 'Unknown admin'} · {l.table_name} · {timeAgo(l.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

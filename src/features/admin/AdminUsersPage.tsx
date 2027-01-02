/**
 * AdminUsersPage — track ALL registered users across every organization.
 *
 * Reads via the admin_list_registered_users() RPC (migration 037), which returns
 * every auth.users account left-joined to its app_users profile + organization.
 * This surfaces signups that never synced a profile (has_profile = false), which
 * a direct select on app_users would miss.
 *
 * Required Supabase function (run once in the SQL editor if not applied):
 *   see supabase/migrations/20240101000039_admin_list_registered_users.sql
 */

import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, RefreshCw, LogOut, Users,
  TrendingUp, Globe, Shield, ChevronDown, ChevronUp, AlertTriangle, CloudOff,
} from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { env } from '../../core/config/env'
import { useAuthStore } from '../../stores/auth-store'
import { newRequestId } from '../../shared/utils/request-id'
import { getCountryInfo, getCountryFromPhone } from '../../core/config/currencies'

type RegisteredUserRow = {
  id: string
  email: string | null
  phone: string | null
  full_name: string | null
  created_at: string
  last_sign_in_at: string | null
  has_profile: boolean
  role: string | null
  is_active: boolean | null
  organization_id: string | null
  organization_name: string | null
  country: string | null
  enterprises_count: number
}

type SyncHealthRow = {
  user_id: string
  email: string | null
  full_name: string | null
  organization_name: string | null
  last_sync_at: string | null
  pending_count: number
  problem_count: number
  last_problem_reason: string | null
  last_problem_table: string | null
  notified_at: string | null
  updated_at: string
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Plain textarea input → paragraph HTML for the email body. */
function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

function relativeTime(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.floor(diffHr / 24)}d ago`
}

type Engagement = 'active' | 'recent' | 'dormant' | 'never'

/** How recently the user actually used the app, from their last sign-in. */
function engagement(u: RegisteredUserRow): Engagement {
  if (!u.last_sign_in_at) return 'never'
  const days = (Date.now() - new Date(u.last_sign_in_at).getTime()) / 86_400_000
  if (days <= 7) return 'active'
  if (days <= 30) return 'recent'
  return 'dormant'
}

const ENGAGEMENT_META: Record<Engagement, { label: string; dot: string; text: string }> = {
  active:  { label: 'Active',   dot: 'bg-green-500',  text: 'text-green-700' },
  recent:  { label: 'Recent',   dot: 'bg-amber-500',  text: 'text-amber-700' },
  dormant: { label: 'Dormant',  dot: 'bg-gray-400',   text: 'text-gray-500' },
  never:   { label: 'Never on', dot: 'bg-red-400',    text: 'text-red-500' },
}

/** A user's country: explicit org country, else inferred from their phone. */
function userCountryCode(u: RegisteredUserRow): string | null {
  return u.country ?? getCountryFromPhone(u.phone)
}

function displayName(u: RegisteredUserRow): string {
  return u.full_name?.trim() || u.email || u.phone || 'Unnamed'
}

const ROLE_COLORS: Record<string, string> = {
  owner:      'bg-amber-100 text-amber-800',
  manager:    'bg-blue-100 text-blue-800',
  supervisor: 'bg-purple-100 text-purple-800',
  worker:     'bg-green-100 text-green-800',
  viewer:     'bg-gray-100 text-gray-700',
}

const ROLES = ['owner', 'manager', 'supervisor', 'worker', 'viewer']

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  return `${months}mo ago`
}

function UserCard({ user, defaultOpen = false }: { user: RegisteredUserRow; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const name = displayName(user)
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const countryCode = userCountryCode(user)
  const country = getCountryInfo(countryCode)
  const eng = ENGAGEMENT_META[engagement(user)]

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full px-4 py-3.5 flex items-center gap-3 text-left"
      >
        {/* Avatar with engagement dot */}
        <div className="relative flex-shrink-0">
          <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
            {initials}
          </div>
          <span
            title={`${eng.label}${user.last_sign_in_at ? ` · last seen ${timeAgo(user.last_sign_in_at)}` : ''}`}
            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${eng.dot}`}
          />
        </div>

        {/* Name + org */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm truncate">{name}</p>
          <p className="text-xs text-gray-400 truncate">
            <span title={country.name}>{country.flag}</span>{' '}
            {user.organization_name ?? (user.has_profile ? 'No org' : 'Not synced')} · {timeAgo(user.created_at)}
          </p>
        </div>

        {/* Role / status badges */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {user.role ? (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${ROLE_COLORS[user.role] ?? 'bg-gray-100 text-gray-700'}`}>
              {user.role}
            </span>
          ) : (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 flex items-center gap-1">
              <CloudOff size={10} /> no profile
            </span>
          )}
          {user.is_active === false && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-500">
              inactive
            </span>
          )}
          {open ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-gray-50 px-4 pb-4 pt-3 space-y-2">
          {user.email && (
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span className="text-gray-400 w-16 flex-shrink-0">Email</span>
              <a href={`mailto:${user.email}`} className="text-primary-600 hover:underline truncate">{user.email}</a>
            </div>
          )}
          {user.phone && (
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span className="text-gray-400 w-16 flex-shrink-0">Phone</span>
              <a href={`tel:${user.phone}`} className="hover:underline">{user.phone}</a>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="text-gray-400 w-16 flex-shrink-0">Country</span>
            <span>
              {country.flag} {country.name}
              {countryCode && !user.country && <span className="text-gray-400"> (from phone)</span>}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="text-gray-400 w-16 flex-shrink-0">Org</span>
            <span>{user.organization_name ?? '—'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="text-gray-400 w-16 flex-shrink-0">Usage</span>
            <span className={eng.text}>
              {eng.label}
              {user.last_sign_in_at ? ` · last seen ${timeAgo(user.last_sign_in_at)}` : ''}
              {` · ${user.enterprises_count} production unit${user.enterprises_count === 1 ? '' : 's'}`}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="text-gray-400 w-16 flex-shrink-0">Profile</span>
            <span className={user.has_profile ? 'text-green-600' : 'text-amber-600'}>
              {user.has_profile ? 'Synced' : 'Not synced — profile/data may be local-only'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="text-gray-400 w-16 flex-shrink-0">Joined</span>
            <span>{formatDate(user.created_at)}</span>
          </div>
          {user.last_sign_in_at && (
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span className="text-gray-400 w-16 flex-shrink-0">Last seen</span>
              <span>{timeAgo(user.last_sign_in_at)}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="text-gray-400 w-16 flex-shrink-0">ID</span>
            <span className="font-mono text-gray-400 truncate">{user.id}</span>
          </div>
        </div>
      )}
    </div>
  )
}

const FUNCTION_SQL = `-- Run once in the Supabase SQL editor (see migration 037):
create or replace function public.admin_list_registered_users()
returns table (
  id uuid, email text, phone text, full_name text,
  created_at timestamptz, last_sign_in_at timestamptz, has_profile boolean,
  role text, is_active boolean, organization_id uuid,
  organization_name text, country text, enterprises_count integer
)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text,
    coalesce(a.phone, u.phone::text),
    coalesce(a.full_name, u.raw_user_meta_data->>'full_name'),
    u.created_at, u.last_sign_in_at, (a.id is not null),
    a.role::text, a.is_active, a.organization_id, o.name, o.country,
    coalesce((select count(*)::integer from public.enterprise_instances ei
      join public.infrastructures inf on inf.id = ei.infrastructure_id
      join public.farm_locations fl on fl.id = inf.farm_location_id
      where fl.organization_id = a.organization_id), 0)
  from auth.users u
  left join public.app_users a     on a.id = u.id
  left join public.organizations o on o.id = a.organization_id
  where auth.email() = 'olamide.eyinla@gmail.com'
  order by u.created_at desc;
$$;
grant execute on function public.admin_list_registered_users() to authenticated;`

export default function AdminUsersPage() {
  const navigate = useNavigate()
  const signOut = useAuthStore(s => s.signOut)

  const [users, setUsers]         = useState<RegisteredUserRow[]>([])
  const [syncHealth, setSyncHealth] = useState<SyncHealthRow[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [search, setSearch]       = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [countryFilter, setCountryFilter] = useState<string>('all')
  const [activityFilter, setActivityFilter] = useState<'all' | Engagement>('all')
  const [showInactive, setShowInactive] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const [composeTarget, setComposeTarget] = useState<SyncHealthRow | null>(null)
  const [composeSubject, setComposeSubject] = useState('')
  const [composeBody, setComposeBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const openCompose = (h: SyncHealthRow) => {
    setComposeTarget(h)
    setComposeSubject('A sync issue in your account has been fixed')
    setComposeBody(
      `Hi ${h.full_name || 'there'},\n\nWe found and fixed a bug that was blocking some of your records from saving to the server. It wasn't anything you did wrong.\n\nPlease open the AgriManagerX app — it should sync automatically, or you may need to tap Retry on the Sync Status page.\n\nReply to this email if anything still looks stuck.`,
    )
    setSendError(null)
  }

  const sendCompose = async () => {
    if (!composeTarget?.email) return
    setSending(true)
    setSendError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('No active session')

      const requestId = newRequestId()
      const res = await fetch(`${env.supabaseUrl}/functions/v1/send-notice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          'X-Request-Id': requestId,
        },
        body: JSON.stringify({
          to: composeTarget.email,
          subject: composeSubject,
          heading: `Hi ${composeTarget.full_name || 'there'},`,
          bodyHtml: textToHtml(composeBody),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        console.warn(`[admin] send-notice (${requestId}) failed:`, json.error)
        throw new Error(json.error ?? `Send failed (${res.status})`)
      }

      await supabase.rpc('admin_mark_sync_health_notified', { p_user_id: composeTarget.user_id })
      setComposeTarget(null)
      setRefreshKey(k => k + 1)
    } catch (e) {
      setSendError(e instanceof Error ? e.message : 'Failed to send')
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    supabase
      .rpc('admin_list_registered_users')
      .then(({ data, error: err }) => {
        if (cancelled) return
        if (err) { setError(err.message); setLoading(false); return }
        setUsers((data as RegisteredUserRow[]) ?? [])
        setLoading(false)
      })

    // Sync-health beacons (best-effort; missing RPC/table shouldn't break the page)
    supabase
      .rpc('admin_list_sync_health')
      .then(({ data, error: err }) => {
        if (cancelled || err) return
        setSyncHealth((data as SyncHealthRow[]) ?? [])
      })

    return () => { cancelled = true }
  }, [refreshKey])

  // Per-country counts (respecting the inactive toggle), sorted by count desc
  const countryBreakdown = useMemo(() => {
    const counts = new Map<string, number>()
    for (const u of users) {
      if (!showInactive && u.is_active === false) continue
      const code = userCountryCode(u) ?? 'unknown'
      counts.set(code, (counts.get(code) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([code, count]) => ({ code, count, ...getCountryInfo(code === 'unknown' ? null : code) }))
      .sort((a, b) => b.count - a.count)
  }, [users, showInactive])

  const stats = useMemo(() => {
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    return {
      total:     users.length,
      active:    users.filter(u => engagement(u) === 'active').length,
      newWeek:   users.filter(u => new Date(u.created_at).getTime() > weekAgo).length,
      countries: new Set(users.map(u => userCountryCode(u)).filter(Boolean)).size,
      unsynced:  users.filter(u => !u.has_profile).length,
    }
  }, [users])

  const filtered = useMemo(() => {
    let list = users
    if (!showInactive) list = list.filter(u => u.is_active !== false)
    if (roleFilter !== 'all') list = list.filter(u => u.role === roleFilter)
    if (countryFilter !== 'all') list = list.filter(u => (userCountryCode(u) ?? 'unknown') === countryFilter)
    if (activityFilter !== 'all') list = list.filter(u => engagement(u) === activityFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(u =>
        displayName(u).toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.phone ?? '').includes(q) ||
        (u.organization_name ?? '').toLowerCase().includes(q) ||
        getCountryInfo(userCountryCode(u)).name.toLowerCase().includes(q)
      )
    }
    return list
  }, [users, search, roleFilter, countryFilter, activityFilter, showInactive])

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Header */}
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/dashboard')} className="text-white/70 hover:text-white text-sm">
            ← App
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg leading-tight">Admin</h1>
            <p className="text-xs text-primary-200">AgriManagerX dashboard</p>
          </div>
          <button onClick={() => setRefreshKey(k => k + 1)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Refresh">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => void signOut()} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Sign out">
            <LogOut size={16} />
          </button>
        </div>

        {/* Tab nav */}
        <div className="max-w-3xl mx-auto flex gap-0 -mb-px overflow-x-auto scrollbar-hide">
          <div className="px-4 py-2.5 text-sm font-semibold border-b-2 border-white text-white whitespace-nowrap">
            Users
          </div>
          <button onClick={() => navigate('/admin')}             className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Contacts</button>
          <button onClick={() => navigate('/admin/partners')}    className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Partners</button>
          <button onClick={() => navigate('/admin/performance')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Performance</button>
          <button onClick={() => navigate('/admin/user-referrals')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Referrals</button>
          <button onClick={() => navigate('/admin/partner-enquiries')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Enquiries</button>
          <button onClick={() => navigate('/admin/partner-agreements')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Agreements</button>
          <button onClick={() => navigate('/admin/institutions')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Institutions</button>
          <button onClick={() => navigate('/admin/audit-log')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Audit Log</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Registered',   value: stats.total,     icon: <Users size={15} /> },
            { label: 'Active (7d)',  value: stats.active,    icon: <TrendingUp size={15} /> },
            { label: 'Countries',    value: stats.countries, icon: <Globe size={15} /> },
            { label: 'No profile',   value: stats.unsynced,  icon: <CloudOff size={15} /> },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
              <div className="text-primary-600 flex justify-center mb-1">{s.icon}</div>
              <p className="text-xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Unsynced-profile note */}
        {!loading && !error && stats.unsynced > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                <span className="font-semibold">{stats.unsynced} of {stats.total} accounts have no synced profile.</span>{' '}
                They registered but their profile never reached the server — their farm data may be local-only on their device.
                This usually points at the org bootstrap / sync path, not visibility.
              </p>
            </div>
          </div>
        )}

        {/* Sync health — users with records the server rejected or still pending */}
        {syncHealth.some(h => h.problem_count > 0) && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
              <CloudOff size={16} className="text-red-500" />
              <p className="text-sm font-semibold text-gray-800">
                Sync health · {syncHealth.filter(h => h.problem_count > 0).length} need attention
              </p>
            </div>
            <div className="divide-y divide-gray-50">
              {syncHealth.filter(h => h.problem_count > 0).map(h => (
                <div key={h.user_id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {h.full_name || h.email || h.user_id}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {h.email}{h.organization_name ? ` · ${h.organization_name}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-red-600 bg-red-50 rounded-full px-2 py-0.5">
                      {h.problem_count} stuck
                    </span>
                  </div>
                  {h.last_problem_reason && (
                    <p className="text-[11px] text-amber-700 mt-1 line-clamp-2">
                      {h.last_problem_table ? `${h.last_problem_table}: ` : ''}{h.last_problem_reason}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <p className="text-[10px] text-gray-400">
                      Last sync {h.last_sync_at ? new Date(h.last_sync_at).toLocaleString() : 'never'}
                      {h.pending_count > 0 ? ` · ${h.pending_count} pending` : ''}
                      {h.notified_at ? ` · notified ${relativeTime(h.notified_at)}` : ''}
                    </p>
                    {h.email && (
                      <button
                        onClick={() => openCompose(h)}
                        className="shrink-0 text-[11px] font-medium text-primary-700 border border-primary-200 rounded-full px-2.5 py-0.5 hover:bg-primary-50"
                      >
                        {h.notified_at ? 'Message again' : 'Message'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Compose — ad hoc email to a flagged user */}
        {composeTarget && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4" onClick={() => !sending && setComposeTarget(null)}>
            <div className="bg-white rounded-2xl w-full max-w-md p-4 space-y-3" onClick={e => e.stopPropagation()}>
              <p className="text-sm font-semibold text-gray-800">
                Message {composeTarget.full_name || composeTarget.email}
              </p>
              <p className="text-xs text-gray-400">{composeTarget.email}</p>
              <input
                type="text"
                value={composeSubject}
                onChange={e => setComposeSubject(e.target.value)}
                placeholder="Subject"
                className="input-base text-sm"
              />
              <textarea
                value={composeBody}
                onChange={e => setComposeBody(e.target.value)}
                rows={8}
                className="input-base text-sm resize-none"
              />
              {sendError && <p className="text-xs text-red-600">{sendError}</p>}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setComposeTarget(null)}
                  disabled={sending}
                  className="flex-1 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={sendCompose}
                  disabled={sending || !composeSubject.trim() || !composeBody.trim()}
                  className="flex-1 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg disabled:opacity-50"
                >
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, org or country…"
            className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {/* Role filters */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${roleFilter === 'all' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
          >
            All roles
          </button>
          {ROLES.map(r => (
            <button
              key={r}
              onClick={() => setRoleFilter(roleFilter === r ? 'all' : r)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${roleFilter === r ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              {r}
            </button>
          ))}
          <button
            onClick={() => setShowInactive(v => !v)}
            className={`ml-auto px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1 ${showInactive ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-white border border-gray-200 text-gray-500'}`}
          >
            <Shield size={11} />
            {showInactive ? 'Hiding inactive' : 'Show inactive'}
          </button>
        </div>

        {/* Country breakdown — click a country to filter */}
        {!loading && !error && countryBreakdown.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Globe size={13} className="text-gray-400" />
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">By country</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {countryBreakdown.map(c => (
                <button
                  key={c.code}
                  onClick={() => setCountryFilter(countryFilter === c.code ? 'all' : c.code)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 ${countryFilter === c.code ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}
                >
                  <span>{c.flag}</span>
                  <span>{c.name}</span>
                  <span className={countryFilter === c.code ? 'text-white/80' : 'text-gray-400'}>{c.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Activity filter — how engaged users are, by last sign-in */}
        {!loading && !error && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp size={13} className="text-gray-400" />
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">By activity</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                ['all', 'All'],
                ['active', 'Active · ≤7d'],
                ['recent', 'Recent · ≤30d'],
                ['dormant', 'Dormant · >30d'],
                ['never', 'Never signed in'],
              ] as const).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setActivityFilter(val)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 ${activityFilter === val ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
                >
                  {val !== 'all' && <span className={`w-2 h-2 rounded-full ${ENGAGEMENT_META[val].dot}`} />}
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Result count */}
        {(search || roleFilter !== 'all' || countryFilter !== 'all' || activityFilter !== 'all') && !loading && (
          <p className="text-xs text-gray-500 -mt-2">
            {filtered.length} user{filtered.length !== 1 ? 's' : ''} match{filtered.length === 1 ? 'es' : ''} your filters
          </p>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-16">
            <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading users…</p>
          </div>
        )}

        {/* Error — most likely the RPC isn't deployed yet */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
            <p className="text-sm text-red-700 font-medium mb-1">Could not load users</p>
            <p className="text-xs text-red-500 mb-3">{error}</p>
            <p className="text-xs text-gray-500 mb-2">
              If this says the function is missing, create it once in the Supabase SQL editor:
            </p>
            <pre className="text-left text-[11px] bg-red-100 rounded-lg p-3 overflow-x-auto text-red-700 whitespace-pre-wrap">{FUNCTION_SQL}</pre>
            <button onClick={() => setRefreshKey(k => k + 1)} className="mt-3 text-sm text-primary-600 font-semibold hover:underline">
              Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-16">
            <Users size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">
              {search || roleFilter !== 'all' || countryFilter !== 'all' || activityFilter !== 'all' ? 'No users match your filters' : 'No users found'}
            </p>
          </div>
        )}

        {/* User list */}
        {!loading && !error && filtered.length > 0 && (
          <div className="space-y-2">
            {filtered.map(u => <UserCard key={u.id} user={u} />)}
          </div>
        )}
      </div>
    </div>
  )
}

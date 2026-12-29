import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, PenLine, FileText, Package, MoreHorizontal,
  Building2, CheckSquare, Eye, X,
  Stethoscope, HardHat, Wallet, Lightbulb, Users, ClipboardList,
  Bell, BellRing, TrendingUp, Receipt, LogOut,
  type LucideIcon,
} from 'lucide-react'
import { useUnreadHighCriticalCount, useAlerts } from '../../core/database/hooks/useAlerts'
import { useAuthStore } from '../../stores/auth-store'
import { useSubscriptionStore } from '../../stores/subscription-store'
import { alertEngine } from '../../core/services/alert-engine'
import { initSyncTriggers } from '../../core/sync/sync-triggers'
import { initReminderScheduler } from '../../core/services/worker-reminder-engine'
import { useWizardStore } from '../../features/farm-setup/wizard-store'
import { SyncStatusIndicator } from '../../features/sync/SyncStatusIndicator'
import { AccountBackupBanner } from '../../features/sync/AccountBackupBanner'
import InstallPrompt from '../components/InstallPrompt'
import { OfflineBanner } from '../components/OfflineBanner'
import type { UserRole } from '../../shared/types'

// ── Notification helper (SW-backed for Android vibration support) ─────────────

async function notify(title: string, opts: NotificationOptions & { vibrate?: number[] }): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready
      await reg.showNotification(title, opts)
      return
    } catch { /* fall through */ }
  }
  new Notification(title, opts)
}

// ── Sync runner ───────────────────────────────────────────────────────────────

function SyncRunner() {
  useEffect(() => {
    const cleanup = initSyncTriggers()
    return cleanup
  }, [])
  return null
}

// ── Reminder engine runner (workers only) ─────────────────────────────────────

function ReminderEngineRunner() {
  const appUser = useAuthStore(s => s.appUser)
  useEffect(() => {
    if (appUser?.role !== 'worker') return
    const scheduler = initReminderScheduler(appUser.id)
    return () => scheduler.stop()
  }, [appUser?.id, appUser?.role])
  return null
}

// ── Daily entry reminder runner ────────────────────────────────────────────────

const DAILY_REMINDER_KEY = 'agri_daily_reminder_last'

function DailyEntryReminderRunner() {
  const amTime = useWizardStore(s => s.reminderAmTime)
  const pmTime = useWizardStore(s => s.reminderPmTime)

  useEffect(() => {
    const check = () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return
      const now = new Date()
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      if (hhmm !== amTime && hhmm !== pmTime) return
      // Avoid duplicate firing within the same minute
      const fireKey = `${hhmm}-${now.toDateString()}`
      if (localStorage.getItem(DAILY_REMINDER_KEY) === fireKey) return
      localStorage.setItem(DAILY_REMINDER_KEY, fireKey)
      void notify('AgriManagerX — Daily Entry', {
        body: 'Time to log today\'s farm records',
        icon: '/icons/icon-192.svg',
        tag: 'daily-entry-reminder',
        vibrate: [200, 100, 200],
      })
    }
    check()
    const interval = setInterval(check, 60_000)
    return () => clearInterval(interval)
  }, [amTime, pmTime])

  return null
}

// ── Subscription loader ───────────────────────────────────────────────────────

function SubscriptionLoader() {
  const appUser          = useAuthStore(s => s.appUser)
  const loadFromSupabase = useSubscriptionStore(s => s.loadFromSupabase)
  useEffect(() => {
    if (appUser?.organizationId) {
      loadFromSupabase(appUser.organizationId).catch(() => { /* offline — keep cached */ })
    }
  }, [appUser?.organizationId]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

// ── Alert engine runner ────────────────────────────────────────────────────────

const NOTIFIED_KEY = 'agri_last_notified_ts'

function AlertEngineRunner() {
  const appUser = useAuthStore(s => s.appUser)
  const alerts  = useAlerts() ?? []
  const notifiedRef = useRef<number>(
    parseInt(localStorage.getItem(NOTIFIED_KEY) ?? '0', 10),
  )

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  useEffect(() => {
    const orgId = appUser?.organizationId
    if (!orgId) return
    const run = () => alertEngine.checkAlerts(orgId).catch(console.error)
    const initialTimer = setTimeout(run, 5_000)
    const interval     = setInterval(run, 30 * 60 * 1_000)
    return () => { clearTimeout(initialTimer); clearInterval(interval) }
  }, [appUser?.organizationId])

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    const lastTs = notifiedRef.current
    const newCritical = alerts.filter(
      a =>
        (a.severity === 'critical' || a.severity === 'high') &&
        !a.isDismissed &&
        new Date(a.createdAt).getTime() > lastTs,
    )
    if (newCritical.length === 0) return
    const now = Date.now()
    notifiedRef.current = now
    localStorage.setItem(NOTIFIED_KEY, String(now))
    if (newCritical.length === 1) {
      void notify('AgriManagerX Alert', {
        body: newCritical[0].message, icon: '/icon-192.png', tag: newCritical[0].id,
        vibrate: [300, 100, 300, 100, 300],
      })
    } else {
      void notify(`AgriManagerX — ${newCritical.length} new alerts`, {
        body: newCritical.map(a => `• ${a.message}`).join('\n'),
        icon: '/icon-192.png', tag: 'agri-bundle',
        vibrate: [300, 100, 300, 100, 300],
      })
    }
  }, [alerts])

  return null
}

// ── Nav items ──────────────────────────────────────────────────────────────────

interface NavItem {
  to: string
  icon: LucideIcon
  label: string
  alertBadge?: boolean
  dividerBefore?: boolean
}

// Bottom nav — mobile, stays compact
export const BOTTOM_NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  owner: [
    { to: '/dashboard',   icon: LayoutDashboard,  label: 'Dashboard', alertBadge: true },
    { to: '/daily-entry', icon: PenLine,          label: 'Entry' },
    { to: '/production',  icon: Building2,         label: 'Production' },
    { to: '/inventory',   icon: Package,           label: 'Inventory' },
    { to: '/reports',     icon: FileText,          label: 'Reports' },
    { to: '/health',      icon: Stethoscope,       label: 'Health' },
    { to: '/more',        icon: MoreHorizontal,    label: 'More' },
  ],
  manager: [
    { to: '/dashboard',   icon: LayoutDashboard,  label: 'Dashboard', alertBadge: true },
    { to: '/daily-entry', icon: PenLine,          label: 'Entry' },
    { to: '/production',  icon: Building2,         label: 'Production' },
    { to: '/inventory',   icon: Package,           label: 'Inventory' },
    { to: '/reports',     icon: FileText,          label: 'Reports' },
    { to: '/health',      icon: Stethoscope,       label: 'Health' },
    { to: '/more',        icon: MoreHorizontal,    label: 'More' },
  ],
  supervisor: [
    { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard', alertBadge: true },
    { to: '/daily-entry', icon: PenLine,          label: 'Entry' },
    { to: '/production', icon: Building2,         label: 'Records' },
    { to: '/more',        icon: MoreHorizontal,    label: 'More' },
  ],
  worker: [
    { to: '/worker/tasks',       icon: CheckSquare, label: 'Tasks' },
    { to: '/worker-entry',       icon: PenLine,     label: 'Entry' },
    { to: '/settings/reminders', icon: BellRing,    label: 'Reminder' },
    { to: '/financials/sale',    icon: TrendingUp,  label: 'Sales' },
    { to: '/financials/expense', icon: Receipt,     label: 'Expense' },
  ],
  viewer: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', alertBadge: true },
    { to: '/reports',   icon: FileText,         label: 'Reports' },
    { to: '/more',      icon: MoreHorizontal,   label: 'More' },
  ],
}

// Sidebar nav — desktop, expanded per role
const SIDEBAR_NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  owner: [
    { to: '/dashboard',               icon: LayoutDashboard, label: 'Dashboard',      alertBadge: true },
    { to: '/daily-entry',             icon: PenLine,          label: 'Daily Entry' },
    { to: '/production',             icon: Building2,        label: 'Production Units', dividerBefore: true },
    { to: '/financials',              icon: Wallet,           label: 'Financials' },
    { to: '/invoicing',               icon: Receipt,          label: 'Invoicing' },
    { to: '/reports',                 icon: FileText,         label: 'Reports' },
    { to: '/inventory',               icon: Package,          label: 'Inventory' },
    { to: '/health',                  icon: Stethoscope,      label: 'Health Schedule' },
    { to: '/labor',                   icon: HardHat,          label: 'Labour' },
    { to: '/decision',                icon: Lightbulb,        label: 'Decision Tools', dividerBefore: true },
    { to: '/team',                    icon: Users,            label: 'Team' },
    { to: '/settings/task-templates', icon: ClipboardList,    label: 'Task Templates' },
    { to: '/alerts',                  icon: Bell,             label: 'Alerts',         dividerBefore: true },
    { to: '/settings/reminders',      icon: BellRing,         label: 'Reminders' },
    { to: '/more',                    icon: MoreHorizontal,   label: 'More',           dividerBefore: true },
  ],
  manager: [
    { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard',      alertBadge: true },
    { to: '/daily-entry', icon: PenLine,          label: 'Daily Entry' },
    { to: '/production', icon: Building2,        label: 'Production Units', dividerBefore: true },
    { to: '/financials',  icon: Wallet,           label: 'Financials' },
    { to: '/invoicing',   icon: Receipt,          label: 'Invoicing' },
    { to: '/reports',     icon: FileText,         label: 'Reports' },
    { to: '/inventory',   icon: Package,          label: 'Inventory' },
    { to: '/health',      icon: Stethoscope,      label: 'Health Schedule' },
    { to: '/labor',       icon: HardHat,          label: 'Labour' },
    { to: '/decision',    icon: Lightbulb,        label: 'Decision Tools', dividerBefore: true },
    { to: '/alerts',      icon: Bell,             label: 'Alerts',         dividerBefore: true },
    { to: '/settings/reminders', icon: BellRing,  label: 'Reminders' },
    { to: '/more',        icon: MoreHorizontal,   label: 'More',           dividerBefore: true },
  ],
  supervisor: [
    { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard',      alertBadge: true },
    { to: '/daily-entry', icon: PenLine,          label: 'Daily Entry' },
    { to: '/production', icon: Building2,        label: 'Records',        dividerBefore: true },
    { to: '/health',      icon: Stethoscope,      label: 'Health Schedule' },
    { to: '/labor',       icon: HardHat,          label: 'Labour' },
    { to: '/alerts',      icon: Bell,             label: 'Alerts',         dividerBefore: true },
    { to: '/settings/reminders', icon: BellRing,  label: 'Reminders' },
    { to: '/more',        icon: MoreHorizontal,   label: 'More',           dividerBefore: true },
  ],
  worker: [
    { to: '/worker/tasks',       icon: CheckSquare, label: 'Tasks' },
    { to: '/worker-entry',       icon: PenLine,     label: 'Entry' },
    { to: '/settings/reminders', icon: BellRing,    label: 'Reminder',  dividerBefore: true },
    { to: '/financials/sale',    icon: TrendingUp,  label: 'Sales',     dividerBefore: true },
    { to: '/financials/expense', icon: Receipt,     label: 'Expense' },
  ],
  viewer: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', alertBadge: true },
    { to: '/reports',   icon: FileText,         label: 'Reports' },
    { to: '/alerts',    icon: Bell,             label: 'Alerts',    dividerBefore: true },
    { to: '/more',      icon: MoreHorizontal,   label: 'More' },
  ],
}

function NavItems({ items, unreadCount, vertical = false }: {
  items: NavItem[]
  unreadCount: number
  vertical?: boolean
}) {
  return (
    <>
      {items.map(({ to, icon: Icon, label, alertBadge, dividerBefore }) => (
        <div key={to}>
          {vertical && dividerBefore && (
            <hr className="my-1 mx-4 border-gray-100 dark:border-gray-700" />
          )}
          <NavLink
            to={to}
            className={({ isActive }) =>
              vertical
                ? `flex items-center gap-3 px-4 py-2.5 rounded-xl mx-2 transition-colors ${
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`
                : `flex-1 flex flex-col items-center justify-center min-h-[56px] py-1.5 gap-0.5 transition-colors ${
                    isActive ? 'text-primary-600' : 'text-gray-400'
                  }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`relative flex items-center justify-center transition-all ${
                  !vertical && isActive
                    ? 'bg-primary-100 dark:bg-primary-900/50 rounded-[10px] w-11 h-7'
                    : !vertical
                    ? 'w-11 h-7'
                    : ''
                }`}>
                  <Icon className={`${vertical ? 'w-6 h-6' : 'w-[22px] h-[22px]'} ${isActive && !vertical ? 'stroke-[2.5]' : ''}`} />
                  {alertBadge && unreadCount > 0 && (
                    <span className="absolute -top-0.5 right-0.5 bg-red-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </span>
                <span className={vertical ? 'text-sm font-medium' : `w-full truncate px-0.5 text-center text-[10px] font-medium leading-none ${isActive ? 'font-semibold' : ''}`}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        </div>
      ))}
    </>
  )
}

// ── Worker sign-out ───────────────────────────────────────────────────────────

function useWorkerSignOut() {
  const signOut  = useAuthStore(s => s.signOut)
  const navigate = useNavigate()
  return async () => {
    await signOut()
    navigate('/auth/welcome', { replace: true })
  }
}

/** Small sign-out button rendered in the top bar on mobile (workers only). */
function WorkerTopBarSignOut() {
  const role        = useAuthStore(s => s.appUser?.role)
  const handleSignOut = useWorkerSignOut()
  if (role !== 'worker') return null
  return (
    <button
      onClick={handleSignOut}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-600 transition-colors lg:hidden"
    >
      <LogOut size={14} />
      Sign Out
    </button>
  )
}

// ── View-As banner ─────────────────────────────────────────────────────────────

function ViewAsBanner() {
  const viewingAs    = useAuthStore(s => s.viewingAs)
  const setViewingAs = useAuthStore(s => s.setViewingAs)
  const navigate     = useNavigate()

  if (!viewingAs) return null

  const ROLE_LABEL: Record<UserRole, string> = {
    owner: 'Owner', manager: 'Manager', supervisor: 'Supervisor',
    worker: 'Worker', viewer: 'Viewer',
  }

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-orange-500 text-white text-xs font-medium z-40 lg:ml-64">
      <Eye size={13} className="shrink-0" />
      <span className="flex-1 truncate">
        Viewing as <span className="font-bold">{viewingAs.fullName}</span>
        {' '}· {ROLE_LABEL[viewingAs.role]}
      </span>
      <button
        onClick={() => { setViewingAs(null); navigate('/dashboard') }}
        className="flex items-center gap-1 bg-white/20 hover:bg-white/30 rounded-md px-2 py-0.5 transition-colors shrink-0"
      >
        <X size={11} />
        Exit
      </button>
    </div>
  )
}

function BottomNav() {
  const role        = useAuthStore(s => (s.viewingAs ?? s.appUser)?.role ?? 'owner')
  const unreadCount = useUnreadHighCriticalCount() ?? 0
  const navItems    = BOTTOM_NAV_BY_ROLE[role]

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[var(--bg-surface)] shadow-[0_-1px_0_rgba(0,0,0,0.08)] dark:border-t dark:border-gray-700 z-50 lg:hidden"
      style={{ paddingBottom: 'var(--sab)' }}
    >
      <div className="flex">
        <NavItems items={navItems} unreadCount={unreadCount} />
      </div>
    </nav>
  )
}

function Sidebar() {
  const role        = useAuthStore(s => (s.viewingAs ?? s.appUser)?.role ?? 'owner')
  const unreadCount = useUnreadHighCriticalCount() ?? 0
  const navItems    = SIDEBAR_NAV_BY_ROLE[role]
  const handleSignOut = useWorkerSignOut()

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-[var(--bg-surface)] z-30">
      <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-700">
        <span className="flex items-center gap-2 text-xl font-bold text-primary-700 dark:text-primary-400 font-body">
          <span>🌾</span>
          <span>AgriManagerX</span>
        </span>
      </div>
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto py-4 space-y-0.5">
        <NavItems items={navItems} unreadCount={unreadCount} vertical />
      </nav>
      {role === 'worker' && (
        <div className="border-t border-gray-100 dark:border-gray-700 p-3">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-sm font-medium"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      )}
    </aside>
  )
}

// ── Shell ──────────────────────────────────────────────────────────────────────

export function MobileShell() {
  return (
    <div className="flex flex-col h-dvh bg-gray-50 dark:bg-[var(--bg-base)] lg:flex-row">
      <SyncRunner />
      <SubscriptionLoader />
      <AlertEngineRunner />
      <ReminderEngineRunner />
      <DailyEntryReminderRunner />
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 lg:ml-64">
        <InstallPrompt />
        <OfflineBanner />
        <AccountBackupBanner />
        <ViewAsBanner />
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 bg-white dark:bg-[var(--bg-surface)]">
          <WorkerTopBarSignOut />
          <SyncStatusIndicator />
        </div>
        <main className="flex-1 overflow-y-auto content-with-nav lg:pb-0">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

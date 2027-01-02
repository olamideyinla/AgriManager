import type { ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import {
  Bell, TrendingUp, TrendingDown, ShoppingCart, CreditCard, CheckCircle,
  Clock, Stethoscope, Users2, ClipboardList, Wrench, Plus, PenLine,
  FileText, UserPlus, Receipt, ArrowRight, WifiOff, AlertTriangle,
  PackageX, Landmark, Banknote, CalendarClock,
} from 'lucide-react'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { useAuthStore } from '../../stores/auth-store'
import { useEffectiveAppUser } from '../../shared/hooks/useEffectiveUser'
import { useUIStore } from '../../stores/ui-store'
import { useSyncStore } from '../../stores/sync-store'
import { useSubscriptionStore } from '../../stores/subscription-store'
import { db } from '../../core/database/db'
import { useTodayEntryStatus, useLastEntryStatus } from '../../core/database/hooks/use-daily-records'
import { useMonthlyFinancials } from '../../core/database/hooks/use-financials'
import { useUpcomingHealthEvents } from '../../core/database/hooks/use-health'
import { useTodayAttendanceSummary } from '../../core/database/hooks/use-labor'
import { useTeamDailyStatus } from '../../core/database/hooks/use-worker-tasks'
import { useMachineryDashboardSummary } from '../../core/database/hooks/use-machinery'
import { useLowStockItems } from '../../core/database/hooks/use-inventory'
import { useAccountsReceivableSummary } from '../../core/database/hooks/use-accounts-receivable'
import { useOrgUsageCounts } from '../../core/database/hooks/use-org-usage'
import { SponsorshipConsentBanner } from '../../shared/components/SponsorshipConsentBanner'
import { FieldOfficerAccessBanner } from '../../shared/components/FieldOfficerAccessBanner'
import { TIERS } from '../../core/config/tiers'
import { useCurrency } from '../../shared/hooks/useCurrency'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { FeatureGate } from '../../shared/components/FeatureGate'
import { BudgetWidget } from './BudgetWidget'
import { UnitCostCard } from './UnitCostCard'
import type { EnterpriseType, EnterpriseInstance, RemittanceObligation } from '../../shared/types'


// ── Greeting ─────────────────────────────────────────────────────────────────

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

// ── Type config ───────────────────────────────────────────────────────────────

const TYPE_ICON: Record<EnterpriseType, string> = {
  layers: '🥚', broilers: '🐔', cattle_dairy: '🐄', cattle_beef: '🐂',
  pigs_breeding: '🐷', pigs_growfinish: '🐖', fish: '🐟',
  crop_annual: '🌾', crop_perennial: '🌳', rabbit: '🐰', custom_animal: '🐾',
}

const TYPE_LABEL: Record<EnterpriseType, string> = {
  layers: 'Layers', broilers: 'Broilers',
  cattle_dairy: 'Dairy Cattle', cattle_beef: 'Beef Cattle',
  pigs_breeding: 'Breeding Pigs', pigs_growfinish: 'Grow/Finish Pigs',
  fish: 'Fish', crop_annual: 'Annual Crop', crop_perennial: 'Perennial Crop',
  rabbit: 'Rabbits', custom_animal: 'Custom Animal',
}

// ── Stock count label per type ─────────────────────────────────────────────────

function stockLabel(ent: EnterpriseInstance): string {
  const n = ent.currentStockCount
  if (n <= 0) return ''
  switch (ent.enterpriseType) {
    case 'layers':
    case 'broilers':          return `${n.toLocaleString()} birds`
    case 'cattle_dairy':
    case 'cattle_beef':       return `${n.toLocaleString()} heads`
    case 'fish':              return `${n.toLocaleString()} fish`
    case 'pigs_breeding':
    case 'pigs_growfinish':   return `${n.toLocaleString()} pigs`
    case 'rabbit':            return `${n.toLocaleString()} rabbits`
    case 'custom_animal':     return `${n.toLocaleString()} ${ent.breedOrVariety ?? 'animals'}`
    case 'crop_annual':
    case 'crop_perennial':    return ent.breedOrVariety ?? ''
    default:                  return ''
  }
}

// ── Production metric per type ────────────────────────────────────────────────

function productionMetric(ent: EnterpriseInstance, latestRecord: any | null, dayOfCycle: number): string {
  switch (ent.enterpriseType) {
    case 'layers': {
      if (!latestRecord) return `Day ${dayOfCycle} — no data yet`
      const stock = ent.currentStockCount || 1
      const hdp = Math.round((latestRecord.totalEggs / stock) * 1000) / 10
      return `${hdp}% HDP · ${latestRecord.totalEggs.toLocaleString()} eggs today`
    }
    case 'broilers':
      return latestRecord?.bodyWeightSampleAvg
        ? `${latestRecord.bodyWeightSampleAvg} kg avg weight · Day ${dayOfCycle}`
        : `Day ${dayOfCycle}`
    case 'cattle_dairy':
      return latestRecord?.milkYieldLiters
        ? `${latestRecord.milkYieldLiters} L milk today`
        : `Day ${dayOfCycle}`
    case 'cattle_beef':
      return `Day ${dayOfCycle}`
    case 'fish':
      return latestRecord?.feedGivenKg
        ? `${latestRecord.feedGivenKg} kg fed · Day ${dayOfCycle}`
        : `Day ${dayOfCycle}`
    case 'pigs_breeding':
    case 'pigs_growfinish':
      return latestRecord?.avgBodyWeightSampleKg
        ? `${latestRecord.avgBodyWeightSampleKg} kg avg · Day ${dayOfCycle}`
        : `Day ${dayOfCycle}`
    case 'rabbit':
      return `Day ${dayOfCycle}`
    case 'custom_animal':
      return latestRecord?.metric1Value != null
        ? `${latestRecord.metric1Name ?? 'Value'}: ${latestRecord.metric1Value}`
        : `Day ${dayOfCycle}`
    case 'crop_annual':
    case 'crop_perennial':
      return latestRecord?.growthStage
        ? `${latestRecord.growthStage} · Day ${dayOfCycle}`
        : `Day ${dayOfCycle}`
    default:
      return `Day ${dayOfCycle}`
  }
}

// ── Dashboard live data ───────────────────────────────────────────────────────

interface DashboardItem {
  enterprise: EnterpriseInstance
  dayOfCycle: number
  latestRecord: any
}

function useDashboardData(userId: string | undefined) {
  return useLiveQuery(async () => {
    if (!userId) return null
    const user = await db.appUsers.get(userId)
    if (!user) return null

    const org = await db.organizations.get(user.organizationId)
    const farmName = org?.name ?? 'Your Farm'

    const locations = await db.farmLocations.where('organizationId').equals(user.organizationId).toArray()
    const locationIds = new Set(locations.map(l => l.id))
    const allInfras = await db.infrastructures.toArray()
    const orgInfraIds = allInfras.filter(i => locationIds.has(i.farmLocationId)).map(i => i.id)

    if (orgInfraIds.length === 0) return { farmName, items: [], pendingSync: 0, hasFarm: locations.length > 0 }

    const enterprises = await db.enterpriseInstances
      .where('infrastructureId').anyOf(orgInfraIds)
      .filter(e => e.status === 'active')
      .toArray()

    const getLatest = async (ent: EnterpriseInstance) => {
      const byTable = (table: any) =>
        table.where('enterpriseInstanceId').equals(ent.id).reverse().sortBy('date').then((r: any[]) => r[0] ?? null)
      switch (ent.enterpriseType) {
        case 'layers':          return byTable(db.layerDailyRecords)
        case 'broilers':        return byTable(db.broilerDailyRecords)
        case 'cattle_dairy':
        case 'cattle_beef':     return byTable(db.cattleDailyRecords)
        case 'fish':            return byTable(db.fishDailyRecords)
        case 'pigs_breeding':
        case 'pigs_growfinish': return byTable(db.pigDailyRecords)
        case 'rabbit':          return byTable(db.rabbitDailyRecords)
        case 'custom_animal':   return byTable(db.customAnimalDailyRecords)
        default:                return null
      }
    }

    const items: DashboardItem[] = await Promise.all(
      enterprises.map(async ent => {
        const latestRecord = await getLatest(ent)
        const dayOfCycle = Math.max(0, Math.floor((Date.now() - new Date(ent.startDate).getTime()) / 86_400_000))
        return { enterprise: ent, dayOfCycle, latestRecord }
      }),
    )

    const countPending = (table: any) => table.where('syncStatus').equals('pending').count() as Promise<number>
    const pendingCounts = await Promise.all([
      countPending(db.layerDailyRecords), countPending(db.broilerDailyRecords),
      countPending(db.cattleDailyRecords), countPending(db.fishDailyRecords),
      countPending(db.cropActivityRecords),
    ])
    const pendingSync = pendingCounts.reduce((s, n) => s + n, 0)

    return { farmName, items, pendingSync, hasFarm: locations.length > 0 }
  }, [userId])
}

function useAlertCounts(userId: string | undefined) {
  return useLiveQuery(async () => {
    if (!userId) return { critical: 0, high: 0 }
    const alerts = await db.alerts
      .filter(a => !a.isDismissed && !a.isRead && (a.severity === 'critical' || a.severity === 'high'))
      .toArray()
    return {
      critical: alerts.filter(a => a.severity === 'critical').length,
      high:     alerts.filter(a => a.severity === 'high').length,
    }
  }, [userId])
}

// The stored `status` field never actually transitions to 'overdue' anywhere
// in the codebase, so overdue has to be computed here from dueDate instead
// of trusted from the record.
function useRemittanceStatus(orgId: string | undefined) {
  return useLiveQuery(async () => {
    if (!orgId) return { due: 0, overdue: 0 }
    const obligations = await db.remittanceObligations
      .where('organizationId').equals(orgId)
      .filter((r: RemittanceObligation) => r.status !== 'remitted')
      .toArray() as RemittanceObligation[]
    const today = format(new Date(), 'yyyy-MM-dd')
    return {
      due: obligations.length,
      overdue: obligations.filter(r => r.dueDate < today).length,
    }
  }, [orgId])
}

// ── Design-system primitives (mirrors the homepage dashboard preview) ──────────

const CARD = 'rounded-2xl border border-ag-border bg-white shadow-sm'

function SyncPill({ pendingSync, problemCount, isOnline }: { pendingSync: number; problemCount: number; isOnline: boolean }) {
  if (!isOnline) return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ag-surface px-2.5 py-1 text-xs font-medium text-ag-body">
      <WifiOff size={12} /> Offline
    </span>
  )
  // Records the server rejected must never be hidden behind "All synced" — surface
  // them even when nothing is pending, so the pill can't imply full success while
  // failures remain (they're actionable on /sync).
  if (problemCount > 0) return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
      <AlertTriangle size={12} /> {problemCount} need attention
    </span>
  )
  if (pendingSync === 0) return (
    <span className="inline-flex items-center gap-1 rounded-full bg-code-green/15 px-2.5 py-1 text-xs font-medium text-code-green">
      <CheckCircle size={12} /> All synced
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-code-amber/15 px-2.5 py-1 text-xs font-medium text-code-amber">
      ↑ {pendingSync} pending
    </span>
  )
}

type Delta = { text: string; up: boolean } | null

// Currency values come formatted as "NGN 1,800,000.00" — too long to fit one
// line in this card width without break-words cutting mid-number. Splitting
// off the code onto its own line keeps both lines short enough to never wrap.
const CURRENCY_CODE_VALUE = /^([A-Z]{2,3})\s(.+)$/

function StatCard({ label, value, delta, sub }: { label: string; value: string; delta?: Delta; sub?: string }) {
  const currencyMatch = value.match(CURRENCY_CODE_VALUE)

  return (
    <div className="rounded-xl border border-appc-line bg-appc-panel p-4">
      <p className="truncate text-xs text-appc-muted">{label}</p>
      {currencyMatch ? (
        <p className="mt-1 leading-tight tabular-nums text-appc-ink">
          <span className="block text-xs font-semibold text-appc-muted">{currencyMatch[1]}</span>
          <span className="block truncate text-xl font-bold sm:text-2xl">{currencyMatch[2]}</span>
        </p>
      ) : (
        <p className="mt-1 break-words text-xl font-bold leading-tight tabular-nums text-appc-ink sm:text-2xl">{value}</p>
      )}
      {delta ? (
        <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${delta.up ? 'text-appc-up' : 'text-code-coral'}`}>
          {delta.up ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {delta.text}
        </p>
      ) : sub ? (
        <p className="mt-1 truncate text-xs text-appc-faint">{sub}</p>
      ) : null}
    </div>
  )
}

function Panel({ title, desc, action, children, className = '' }: {
  title: string; desc?: string; action?: ReactNode; children: ReactNode; className?: string
}) {
  return (
    <section className={`${CARD} p-5 md:p-6 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ag-ink">{title}</h2>
          {desc && <p className="mt-0.5 text-sm text-ag-body">{desc}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

// Compact status card (alerts, health, attendance, team, machinery)
function StatusCard({ icon, tint, title, badge, sub, onClick }: {
  icon: ReactNode; tint: string; title: string; badge?: number; sub: ReactNode; onClick: () => void
}) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-3 ${CARD} p-3.5 text-left transition-shadow hover:shadow-md`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ag-ink">
          {title}
          {badge != null && <span className="rounded-full bg-ag-600 px-1.5 py-0.5 text-[0.65rem] font-bold text-white">{badge}</span>}
        </p>
        <div className="mt-0.5 text-xs text-ag-body">{sub}</div>
      </div>
      <ArrowRight size={16} className="shrink-0 text-ag-200" />
    </button>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  usePageTitle('Dashboard')
  const navigate = useNavigate()
  const userId   = useAuthStore(s => s.user?.id)
  const isOnline = useUIStore(s => s.isOnline)
  // Accurate across ALL synced tables (RC-8): the engine's live pending count,
  // not the 5-table subset the dashboard query happens to look at.
  const pendingAll = useSyncStore(s => s.pendingCount)
  const problemCount = useSyncStore(s => s.problemCount)

  const data        = useDashboardData(userId)
  const alertCounts = useAlertCounts(userId)
  const entryStatus = useTodayEntryStatus()
  const { fmt }     = useCurrency()
  const appUser     = useEffectiveAppUser()
  const healthEvents = useUpcomingHealthEvents(appUser?.organizationId, 1)
  const attendanceSummary = useTodayAttendanceSummary(appUser?.organizationId)

  const now     = new Date()
  const isTeamRole = appUser?.role === 'owner' || appUser?.role === 'manager' || appUser?.role === 'supervisor'
  const isManager  = appUser?.role === 'owner' || appUser?.role === 'manager'
  const isWorker   = appUser?.role === 'worker'
  const teamTaskStatus = useTeamDailyStatus(isTeamRole ? appUser?.organizationId : undefined, format(now, 'yyyy-MM-dd'))
  const machinerySummary = useMachineryDashboardSummary(appUser?.organizationId)
  const year    = now.getFullYear()
  const month   = now.getMonth() + 1
  const financials = useMonthlyFinancials(year, month)
  const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 }
  const lastFinancials = useMonthlyFinancials(prev.y, prev.m)

  const lowStockItems = useLowStockItems()
  const arSummary = useAccountsReceivableSummary(appUser?.organizationId)
  const usageCounts = useOrgUsageCounts(appUser?.organizationId)
  const remittanceStatus = useRemittanceStatus(isManager ? appUser?.organizationId : undefined)
  const lastEntryStatus = useLastEntryStatus()
  const tier = useSubscriptionStore(s => s.tier)

  const totalAlerts    = (alertCounts?.critical ?? 0) + (alertCounts?.high ?? 0)
  const pendingEntries = entryStatus?.filter(s => !s.hasEntryToday) ?? []
  const dueHealthEvents = (healthEvents ?? []).filter(e => e.status === 'due_today' || e.status === 'overdue')
  const teamTaskAvgPct = teamTaskStatus && teamTaskStatus.length > 0
    ? Math.round(teamTaskStatus.reduce((s, w) => s + w.pct, 0) / teamTaskStatus.length)
    : null
  const teamTasksDoneCount = teamTaskStatus?.filter(w => w.pct === 100).length ?? 0

  // Approaching-limit = at/above 80% of any non-unlimited cap for this tier.
  const limitWarning = (() => {
    if (!usageCounts) return null
    const limits = TIERS[tier].limits
    const checks: { key: string; count: number; max: number }[] = [
      { key: 'production units', count: usageCounts.enterprises, max: limits.maxEnterprises },
      { key: 'farm locations',   count: usageCounts.locations,   max: limits.maxLocations },
      { key: 'team members',     count: usageCounts.users,       max: limits.maxUsers },
    ]
    const hit = checks.find(c => c.max !== -1 && c.count >= c.max * 0.8)
    return hit ? { ...hit, tierName: TIERS[tier].name } : null
  })()

  // A unit with no entry ever recorded only counts as "stale" once it has
  // existed for 3+ days — a unit added this morning shouldn't nudge immediately.
  const dayOfCycleById = new Map((data?.items ?? []).map(i => [i.enterprise.id, i.dayOfCycle]))
  const staleUnits = (lastEntryStatus ?? []).filter(s => {
    if (s.daysSinceLastEntry !== null) return s.daysSinceLastEntry >= 3
    return (dayOfCycleById.get(s.enterpriseId) ?? 0) >= 3
  })

  const firstName  = appUser?.fullName?.split(' ')[0] ?? ''
  const initial    = firstName.charAt(0).toUpperCase() || 'U'
  const activeUnits = data?.items.length ?? 0
  const entriesTotal = entryStatus?.length ?? 0
  const entriesDone  = entriesTotal - pendingEntries.length

  // Real month-over-month net delta
  const netDelta: Delta = financials && lastFinancials
    ? {
        text: `${financials.net - lastFinancials.net >= 0 ? '+' : '−'}${fmt(Math.abs(financials.net - lastFinancials.net))} vs last month`,
        up: financials.net - lastFinancials.net >= 0,
      }
    : null

  // Real activity feed — most-recent production records and financial
  // transactions across the org, merged and capped at 5 total.
  const productionActivity = (data?.items ?? [])
    .filter(i => i.latestRecord?.date)
    .map(i => ({
      kind: 'production' as const,
      key: i.enterprise.id,
      when: i.latestRecord.date as string,
      icon: TYPE_ICON[i.enterprise.enterpriseType],
      title: i.enterprise.name,
      detail: productionMetric(i.enterprise, i.latestRecord, i.dayOfCycle),
      onClick: () => navigate(`/enterprises/${i.enterprise.id}`),
    }))
  const financialActivity = (financials?.transactions ?? [])
    .map(t => ({
      kind: 'financial' as const,
      key: t.id,
      when: t.date,
      icon: t.type === 'income' ? <ShoppingCart size={15} /> : <CreditCard size={15} />,
      title: t.type === 'income' ? 'Sale recorded' : 'Expense recorded',
      detail: fmt(t.amount),
      onClick: () => navigate('/financials'),
    }))
  const activity = [...productionActivity, ...financialActivity]
    .sort((a, b) => String(b.when).localeCompare(String(a.when)))
    .slice(0, 5)

  // Quick actions — mirror the homepage preview, gated by role / feature
  const quickActions = [
    { icon: <PenLine size={18} />, label: 'Record Production', desc: 'Eggs, feed, mortality', path: '/daily-entry', tint: 'bg-sky-50 text-code-sky', show: true },
    { icon: <FileText size={18} />, label: 'Generate Report', desc: 'Share weekly results', path: '/reports', tint: 'bg-violet-50 text-violet-500', show: !isWorker },
    { icon: <UserPlus size={18} />, label: 'Invite Team', desc: 'Add workers by code', path: '/team', tint: 'bg-emerald-50 text-code-green', show: isManager },
    { icon: <Receipt size={18} />, label: 'Create Invoice', desc: 'Bill your buyers', path: '/invoicing', tint: 'bg-amber-50 text-code-amber', show: !isWorker },
    { icon: <ShoppingCart size={18} />, label: 'Record Sale', desc: 'Log income', path: '/financials/sale', tint: 'bg-emerald-50 text-code-green', show: true },
    { icon: <CreditCard size={18} />, label: 'Record Expense', desc: 'Log a cost', path: '/financials/expense', tint: 'bg-amber-50 text-code-amber', show: true },
  ].filter(a => a.show)

  const isLoading = data === undefined

  return (
    <div className="fade-in min-h-full bg-ag-surface">
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 md:px-6 md:py-6 lg:px-8">

        {/* ── Header ───────────────────────────────────────────────────── */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ag-ink">Dashboard</h1>
            <p className="mt-0.5 text-sm text-ag-body">
              {greeting()}{firstName ? `, ${firstName}` : ''}.{' '}
              {data?.farmName ? <>Here is <span className="font-medium text-ag-ink">{data.farmName}</span>.</> : null}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <SyncPill pendingSync={Math.max(pendingAll, data?.pendingSync ?? 0)} problemCount={problemCount} isOnline={isOnline} />
            <button
              onClick={() => navigate('/alerts')}
              aria-label="Alerts"
              className="relative grid size-9 place-items-center rounded-full border border-ag-border bg-white text-ag-body transition-colors hover:bg-ag-subtle"
            >
              <Bell size={17} />
              {totalAlerts > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-code-coral px-1 text-[0.6rem] font-bold text-white">
                  {totalAlerts}
                </span>
              )}
            </button>
            <button
              onClick={() => navigate('/settings/profile')}
              aria-label="Profile"
              className="grid size-9 place-items-center rounded-full bg-ag-600 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              {initial}
            </button>
          </div>
        </header>

        {/* ── KPI row ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {isLoading ? (
            [...Array(5)].map((_, i) => <div key={i} className="h-[92px] animate-pulse rounded-xl border border-appc-line bg-appc-panel" />)
          ) : (
            <>
              <StatCard label="Active Units" value={String(activeUnits)} sub={pendingEntries.length > 0 ? `${pendingEntries.length} need entry today` : 'All tracked'} />
              <StatCard label="Today's Entries" value={entriesTotal ? `${entriesDone}/${entriesTotal}` : '—'} sub={pendingEntries.length > 0 ? `${pendingEntries.length} pending` : entriesTotal ? 'All recorded' : 'No units yet'} />
              <StatCard label={`${format(now, 'MMMM')} Net`} value={fmt(financials?.net ?? 0)} delta={netDelta} sub={financials ? undefined : '—'} />
              <StatCard label={`${format(now, 'MMMM')} Income`} value={fmt(financials?.income ?? 0)} sub={format(now, 'MMMM yyyy')} />
              <StatCard label="Open Alerts" value={String(totalAlerts)} sub={alertCounts?.critical ? `${alertCounts.critical} critical` : totalAlerts ? `${totalAlerts} high priority` : 'All clear'} />
            </>
          )}
        </div>

        {/* ── Empty state (no farm / no units) ─────────────────────────── */}
        {data !== undefined && data !== null && data.items.length === 0 && (
          <div className={`${CARD} p-10 text-center`}>
            <p className="mb-2 text-4xl">🌱</p>
            {isManager ? (
              data.hasFarm ? (
                <>
                  <p className="text-base font-semibold text-ag-ink">No active production units</p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-ag-body">Add a flock, herd, pond, or crop to start tracking.</p>
                  <button onClick={() => navigate('/farm-setup')} className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ag-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-ag-700">
                    <Plus size={16} /> Add production unit
                  </button>
                  <button onClick={() => navigate('/settings/farms')} className="mx-auto mt-3 block text-xs font-semibold text-ag-600 hover:underline">
                    Set up an additional farm
                  </button>
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-ag-ink">Let's set up your farm</p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-ag-body">Add your farm, then your production units, to start tracking.</p>
                  <button onClick={() => navigate('/farm-setup')} className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ag-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-ag-700">
                    Set up Farm
                  </button>
                </>
              )
            ) : (
              <>
                <p className="text-base font-semibold text-ag-ink">No production units assigned</p>
                <p className="mt-1 text-sm text-ag-body">Contact your farm owner to get access.</p>
              </>
            )}
          </div>
        )}

        {/* ── Sponsorship consent banner ───────────────────────────────── */}
        <SponsorshipConsentBanner />
        <FieldOfficerAccessBanner />

        {/* ── Alerts banner ────────────────────────────────────────────── */}
        {totalAlerts > 0 && (
          <button
            onClick={() => navigate('/alerts')}
            className="flex w-full items-center gap-3 rounded-2xl border border-code-coral/30 bg-code-coral/10 p-4 text-left transition-colors hover:bg-code-coral/15"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-code-coral/15 text-code-coral"><Bell size={18} /></span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-ag-ink">{totalAlerts} alert{totalAlerts > 1 ? 's' : ''} need{totalAlerts > 1 ? '' : 's'} attention</p>
              <p className="text-xs text-ag-body">
                {alertCounts?.critical ? `${alertCounts.critical} critical` : ''}
                {alertCounts?.critical && alertCounts.high ? ', ' : ''}
                {alertCounts?.high ? `${alertCounts.high} high priority` : ''}
              </p>
            </div>
            <ArrowRight size={16} className="text-code-coral" />
          </button>
        )}

        {/* ── Stale-entry nudge ────────────────────────────────────────── */}
        {staleUnits.length > 0 && (
          <button
            onClick={() => navigate('/daily-entry')}
            className="flex w-full items-center gap-3 rounded-2xl border border-code-amber/30 bg-code-amber/10 p-4 text-left transition-colors hover:bg-code-amber/15"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-code-amber/15 text-code-amber"><CalendarClock size={18} /></span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-ag-ink">
                {staleUnits.length} unit{staleUnits.length > 1 ? 's haven\'t' : ' hasn\'t'} been updated in a while
              </p>
              <p className="text-xs text-ag-body">{staleUnits.slice(0, 3).map(s => s.enterpriseName).join(' · ')}</p>
            </div>
            <ArrowRight size={16} className="text-code-amber" />
          </button>
        )}

        {/* ── Main grid ────────────────────────────────────────────────── */}
        {data?.items && data.items.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-3">

            {/* Left column (2/3) */}
            <div className="space-y-5 lg:col-span-2">

              {/* Production units */}
              <Panel
                title="Production Units"
                desc="Live status across your farm."
                action={isManager ? (
                  <button onClick={() => navigate('/farm-setup')} className="inline-flex items-center gap-1 rounded-full border border-ag-border px-3 py-1.5 text-xs font-semibold text-ag-ink transition-colors hover:bg-ag-subtle">
                    <Plus size={13} /> Add
                  </button>
                ) : undefined}
              >
                <div className="divide-y divide-ag-border">
                  {data.items.map(({ enterprise, dayOfCycle, latestRecord }) => {
                    const stock = stockLabel(enterprise)
                    return (
                      <button
                        key={enterprise.id}
                        onClick={() => navigate(`/enterprises/${enterprise.id}`)}
                        className="flex w-full items-center gap-3 py-3 text-left transition-colors first:pt-0 last:pb-0 hover:bg-ag-subtle/40"
                      >
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ag-subtle text-2xl">{TYPE_ICON[enterprise.enterpriseType]}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-appc-faint">{enterprise.name}</p>
                          <p className="truncate text-sm font-semibold leading-snug">
                            <span className="text-ag-600">{TYPE_LABEL[enterprise.enterpriseType]}</span>
                            {stock ? <span className="font-normal text-appc-muted"> · {stock}</span> : null}
                          </p>
                          <p className="mt-0.5 truncate text-sm font-bold text-ag-ink">{productionMetric(enterprise, latestRecord, dayOfCycle)}</p>
                        </div>
                        <ArrowRight size={16} className="shrink-0 text-ag-200" />
                      </button>
                    )
                  })}
                </div>
              </Panel>

              {/* Unit cost per production unit */}
              <FeatureGate feature="unit_economics" softLock>
                <Panel title="Unit Cost" desc="Cost per unit, based on expenses logged against each production unit.">
                  <UnitCostCard enterprises={data.items.map(i => i.enterprise)} />
                </Panel>
              </FeatureGate>

              {/* Today's entries strip */}
              {entryStatus !== undefined && entryStatus.length > 0 && (
                <Panel
                  title="Today's Entries"
                  desc="Tap a unit to record today's data."
                  action={pendingEntries.length > 0 ? (
                    <button onClick={() => navigate('/daily-entry')} className="inline-flex items-center gap-1 rounded-full bg-ag-subtle px-3 py-1.5 text-xs font-semibold text-ag-700 transition-colors hover:bg-ag-100">
                      Enter data <ArrowRight size={13} />
                    </button>
                  ) : undefined}
                >
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {entryStatus.map(s => (
                      <button
                        key={s.enterpriseId}
                        onClick={() => navigate(`/enterprises/${s.enterpriseId}`)}
                        className={`flex w-16 shrink-0 flex-col items-center gap-1 rounded-xl border p-2.5 transition-colors ${
                          s.hasEntryToday ? 'border-code-green/30 bg-code-green/10' : 'border-code-amber/30 bg-code-amber/10'
                        }`}
                      >
                        <span className="text-2xl">{TYPE_ICON[s.enterpriseType]}</span>
                        <p className="w-full truncate text-center text-xs font-semibold text-ag-ink">{s.enterpriseName.split(' ')[0]}</p>
                        {s.hasEntryToday ? <CheckCircle size={12} className="text-code-green" /> : <Clock size={12} className="text-code-amber" />}
                      </button>
                    ))}
                  </div>
                </Panel>
              )}

              {/* Activity feed */}
              <Panel title="Activity Feed" desc="Latest records across your farm.">
                {activity.length > 0 ? (
                  <div className="divide-y divide-ag-border">
                    {activity.map(item => (
                      <button
                        key={`${item.kind}-${item.key}`}
                        onClick={item.onClick}
                        className="flex w-full items-start gap-3 py-3 text-left first:pt-0 last:pb-0 transition-colors hover:bg-ag-subtle/40"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ag-subtle text-base">{item.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ag-ink">{item.title}</p>
                          <p className="truncate text-xs text-ag-body">{item.detail}</p>
                        </div>
                        <span className="shrink-0 text-xs text-appc-faint">
                          {(() => { try { return formatDistanceToNow(parseISO(item.when), { addSuffix: true }) } catch { return '' } })()}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-sm text-ag-body">No records yet. Entries will appear here as your team logs production.</p>
                )}
              </Panel>
            </div>

            {/* Right column (1/3) */}
            <div className="space-y-5">

              {/* Quick actions */}
              <Panel title="Quick Actions" desc="Record work or share results with one tap.">
                <div className="grid grid-cols-2 gap-2.5">
                  {quickActions.map(a => (
                    <button
                      key={a.label}
                      onClick={() => navigate(a.path)}
                      className="rounded-xl border border-ag-border p-3 text-left transition-shadow hover:shadow-md"
                    >
                      <span className={`mb-2 grid size-8 place-items-center rounded-lg ${a.tint}`}>{a.icon}</span>
                      <p className="text-sm font-semibold leading-tight text-ag-ink">{a.label}</p>
                      <p className="mt-0.5 text-xs text-appc-faint">{a.desc}</p>
                    </button>
                  ))}
                </div>
              </Panel>

              {/* Financial snapshot */}
              {financials && (financials.income > 0 || financials.expenses > 0) && (
                <Panel
                  title={`${format(now, 'MMMM')} Financials`}
                  action={<button onClick={() => navigate('/financials')} className="text-xs font-semibold text-ag-600 hover:underline">Details →</button>}
                >
                  <div className="space-y-2.5">
                    {[
                      { label: 'Income',   value: financials.income,   color: 'text-code-green' },
                      { label: 'Expenses', value: financials.expenses, color: 'text-code-coral' },
                      { label: 'Net',      value: financials.net,      color: financials.net >= 0 ? 'text-code-green' : 'text-code-coral' },
                    ].map(({ label, value, color }, i) => (
                      <div key={label} className={`flex items-center justify-between gap-3 ${i === 2 ? 'border-t border-ag-border pt-2.5' : ''}`}>
                        <span className="text-sm text-ag-body">{label}</span>
                        <span className={`truncate text-base font-bold tabular-nums ${color}`}>{fmt(value)}</span>
                      </div>
                    ))}
                  </div>
                </Panel>
              )}

              {/* Budget widget (existing component, preserved) */}
              {appUser?.organizationId && <BudgetWidget orgId={appUser.organizationId} />}

              {/* Status cards */}
              {attendanceSummary?.unrecorded && (
                <StatusCard
                  icon={<Users2 size={18} />} tint="bg-orange-50 text-orange-500" title="Attendance not recorded"
                  sub={`${attendanceSummary.permanentCount} permanent worker${attendanceSummary.permanentCount !== 1 ? 's' : ''} pending`}
                  onClick={() => navigate('/labor')}
                />
              )}
              {dueHealthEvents.length > 0 && (
                <StatusCard
                  icon={<Stethoscope size={18} />} tint="bg-teal-50 text-teal-500" title="Health alerts" badge={dueHealthEvents.length}
                  sub={dueHealthEvents.slice(0, 2).map(e => e.name).join(' · ')}
                  onClick={() => navigate('/health')}
                />
              )}
              {isTeamRole && teamTaskStatus !== undefined && teamTaskStatus.length > 0 && (
                <StatusCard
                  icon={<ClipboardList size={18} />} tint="bg-indigo-50 text-indigo-500" title="Team tasks"
                  sub={`${teamTaskAvgPct}% avg · ${teamTasksDoneCount}/${teamTaskStatus.length} workers done`}
                  onClick={() => navigate('/team/tasks')}
                />
              )}
              {machinerySummary && machinerySummary.totalMachines > 0 && (
                <FeatureGate feature="machinery_equipment">
                  <StatusCard
                    icon={<Wrench size={18} />} tint="bg-slate-100 text-slate-500" title="Machinery"
                    sub={<>{machinerySummary.activeCount} machine{machinerySummary.activeCount !== 1 ? 's' : ''} active{machinerySummary.maintenanceDueCount > 0 ? <span className="font-medium text-code-amber"> · {machinerySummary.maintenanceDueCount} maintenance due</span> : null}</>}
                    onClick={() => navigate('/machinery')}
                  />
                </FeatureGate>
              )}
              {lowStockItems && lowStockItems.length > 0 && (
                <StatusCard
                  icon={<PackageX size={18} />} tint="bg-rose-50 text-rose-500" title="Low on stock" badge={lowStockItems.length}
                  sub={lowStockItems.slice(0, 2).map(i => i.name).join(' · ')}
                  onClick={() => navigate('/inventory')}
                />
              )}
              {isManager && arSummary && arSummary.count > 0 && (
                <FeatureGate feature="accounts_receivable">
                  <StatusCard
                    icon={<Landmark size={18} />} tint="bg-cyan-50 text-cyan-600" title="Accounts receivable"
                    sub={`${fmt(arSummary.totalOutstanding)} outstanding${arSummary.overdueCount > 0 ? ` · ${arSummary.overdueCount} overdue` : ''}`}
                    onClick={() => navigate('/financials/ar')}
                  />
                </FeatureGate>
              )}
              {isManager && limitWarning && (
                <StatusCard
                  icon={<AlertTriangle size={18} />} tint="bg-amber-50 text-code-amber" title={`Approaching your ${limitWarning.tierName} plan limit`}
                  sub={`${limitWarning.count}/${limitWarning.max} ${limitWarning.key} used`}
                  onClick={() => navigate('/settings/subscription')}
                />
              )}
              {isManager && remittanceStatus && remittanceStatus.due > 0 && (
                <FeatureGate feature="payroll">
                  <StatusCard
                    icon={<Banknote size={18} />} tint="bg-fuchsia-50 text-fuchsia-600" title="Payroll remittances" badge={remittanceStatus.due}
                    sub={remittanceStatus.overdue > 0 ? `${remittanceStatus.overdue} overdue` : `${remittanceStatus.due} due`}
                    onClick={() => navigate('/payroll')}
                  />
                </FeatureGate>
              )}
            </div>
          </div>
        )}

        {/* Quick actions on empty state (so new users can still act) */}
        {data !== undefined && data !== null && data.items.length === 0 && (
          <Panel title="Quick Actions" desc="Record work or share results with one tap.">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {quickActions.map(a => (
                <button key={a.label} onClick={() => navigate(a.path)} className="rounded-xl border border-ag-border p-3 text-left transition-shadow hover:shadow-md">
                  <span className={`mb-2 grid size-8 place-items-center rounded-lg ${a.tint}`}>{a.icon}</span>
                  <p className="text-sm font-semibold leading-tight text-ag-ink">{a.label}</p>
                  <p className="mt-0.5 text-xs text-appc-faint">{a.desc}</p>
                </button>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}

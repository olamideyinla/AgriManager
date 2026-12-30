import type { ReactNode } from 'react'
import { usePageTitle } from '../../../shared/hooks/usePageTitle'
import {
  ArrowRight, Wrench, PenLine, BarChart3, Lightbulb,
  Building2, Layers, Boxes, Upload, Users, Eye, UserPlus,
  Stethoscope, Syringe, ClipboardCheck, ShieldAlert,
  FileText, Bell, Wallet, Receipt, HardHat, Banknote,
  WifiOff, RefreshCw, Check,
  type LucideIcon,
} from 'lucide-react'
import HomeNav from './HomeNav'
import Footer from './sections/Footer'

// ── The 5-step spine ────────────────────────────────────────────────────────────
const STEPS: { n: string; icon: LucideIcon; t: string; d: string }[] = [
  { n: '1', icon: Wrench, t: 'Set up your farm', d: 'Map your locations, houses, and production units once in a short wizard.' },
  { n: '2', icon: Users, t: 'Add your team & roles', d: 'Invite people and give each one exactly the access their job needs.' },
  { n: '3', icon: PenLine, t: 'Log daily', d: 'You and your workers tap in a few numbers each day, on any phone, online or off.' },
  { n: '4', icon: Stethoscope, t: 'Stay on schedule', d: 'Keep every flock and herd on its vaccination and treatment plan.' },
  { n: '5', icon: BarChart3, t: 'See it roll up & act', d: 'Every entry flows into live dashboards, reports, and alerts you can act on.' },
]

// ── Roles ─────────────────────────────────────────────────────────────────────────
const ROLES: { name: string; scope: string; can: string[]; accent: string }[] = [
  {
    name: 'Owner',
    scope: 'Full access, all locations',
    accent: 'bg-ag-600 text-white',
    can: ['Everything below', 'Manage users & settings', 'View & export financials', 'Billing and the whole farm'],
  },
  {
    name: 'Manager',
    scope: 'Assigned locations only',
    accent: 'bg-ag-100 text-ag-700',
    can: ['Create, edit & delete records', 'Financials, reports & export', 'Manage inventory & farms', 'Run the day to day'],
  },
  {
    name: 'Supervisor',
    scope: 'Assigned infrastructure only',
    accent: 'bg-ag-100 text-ag-700',
    can: ['Create & edit records', 'Complete health events', 'Oversee their houses or pens', 'No financials, no delete'],
  },
  {
    name: 'Worker',
    scope: 'Assigned infrastructure only',
    accent: 'bg-ag-100 text-ag-700',
    can: ['Daily entry on their phone', 'Task list & reminders', 'Quick sales & expense capture', 'Sees only what they work on'],
  },
  {
    name: 'Viewer',
    scope: 'Read only',
    accent: 'bg-ag-100 text-ag-700',
    can: ['View records', 'View reports', 'No editing', 'For investors & accountants'],
  },
]

// ── Daily logging ───────────────────────────────────────────────────────────────
const LOGGING: { icon: LucideIcon; t: string; d: string }[] = [
  { icon: PenLine, t: 'Daily Entry', d: 'Production forms tuned to each type of unit, plus a fast grid screen for logging many houses at once.' },
  { icon: ClipboardCheck, t: 'Tasks & templates', d: 'Build reusable task templates and assign them to workers so nothing routine gets missed.' },
  { icon: Bell, t: 'Reminders', d: 'Morning and evening push reminders nudge workers to log before the day runs away.' },
  { icon: Receipt, t: 'Quick capture', d: 'Workers record a sale or an expense in seconds, straight from the bottom bar.' },
]

// ── Health records ──────────────────────────────────────────────────────────────
const HEALTH: { icon: LucideIcon; t: string; d: string }[] = [
  { icon: Stethoscope, t: 'Health schedule', d: 'Every vaccination and treatment due across your units, laid out on one calendar.' },
  { icon: Syringe, t: 'Protocols', d: 'Define reusable vaccination and medication protocols once and apply them to any unit.' },
  { icon: ClipboardCheck, t: 'Complete events', d: 'Mark each scheduled event done, with a dated record kept per batch for full traceability.' },
  { icon: ShieldAlert, t: 'Withdrawal tracker', d: 'Tracks egg and meat withdrawal windows after medication so nothing is sold too early.' },
]

// ── Reports ─────────────────────────────────────────────────────────────────────
const REPORTS: { t: string; d: string }[] = [
  { t: 'Production Efficiency', d: 'FCR, production %, mortality and performance trends per unit.' },
  { t: 'Batch Comparison', d: 'Line up flocks or batches side by side to see which really performs.' },
  { t: 'Machinery Report', d: 'Usage, cost, and maintenance across your equipment and assets.' },
  { t: 'Loan Readiness', d: 'A clean, lender ready financial summary you can hand to a bank.' },
]

// ── Money & people ──────────────────────────────────────────────────────────────
const MONEY: { icon: LucideIcon; t: string; d: string }[] = [
  { icon: Wallet, t: 'Financials', d: 'Record every sale and expense, track accounts receivable, and see profit by unit.' },
  { icon: Receipt, t: 'Invoicing', d: 'Generate professional invoices for buyers straight from your sales.' },
  { icon: HardHat, t: 'Labour', d: 'Manage your workers, their assignments, and attendance in one place.' },
  { icon: Banknote, t: 'Payroll', d: 'Set up worker pay, run payroll with the right deductions, and issue payslips.' },
  { icon: Boxes, t: 'Inventory & procurement', d: 'Receive, issue, and adjust stock of feed, drugs, and supplies with running balances.' },
]

function Section({
  id, eyebrow, title, lead, children, surface = false,
}: {
  id?: string
  eyebrow: string
  title: string
  lead?: string
  surface?: boolean
  children: ReactNode
}) {
  return (
    <section id={id} className={`scroll-mt-24 ${surface ? 'bg-ag-surface' : ''}`}>
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-ag-600">{eyebrow}</p>
          <h2 className="mt-2 text-balance text-display-md font-bold tracking-tight text-ag-ink">{title}</h2>
          {lead && <p className="mt-3 text-lg text-ag-body">{lead}</p>}
        </div>
        {children}
      </div>
    </section>
  )
}

function Card({ icon: Icon, t, d }: { icon: LucideIcon; t: string; d: string }) {
  return (
    <article className="rounded-2xl border border-ag-border bg-white p-6">
      <span className="grid size-11 place-items-center rounded-xl bg-ag-subtle text-ag-600"><Icon size={20} /></span>
      <h3 className="mt-4 font-bold text-ag-ink">{t}</h3>
      <p className="mt-1 text-sm text-ag-body">{d}</p>
    </article>
  )
}

export default function HowItWorksPage() {
  usePageTitle('How AgriManagerX Works | Farm Management, Teams, Health & Reports')

  return (
    <div className="min-h-dvh overflow-x-hidden bg-ag-bg font-sans text-ag-ink antialiased">
      <HomeNav />
      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-4 pt-12 text-center md:px-6 md:pt-20">
          <p className="text-sm font-semibold uppercase tracking-wide text-ag-600">How it works</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-balance text-display-lg font-bold tracking-tight text-ag-ink">
            Run your whole farm from one app, online or offline.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-lg text-ag-body">
            From setup to roles, daily records, health schedules, and bank ready reports,
            here is exactly how AgriManagerX turns daily entries into a farm that runs as one system.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a href="/auth/signup" className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ag-600 px-7 text-base font-semibold text-white transition-colors hover:bg-ag-700 sm:w-auto">
              Get Started Free <ArrowRight size={18} />
            </a>
            <a href="/contact" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-ag-200 bg-white/70 px-7 text-base font-semibold text-ag-ink transition-colors hover:bg-white sm:w-auto">
              Talk to Sales
            </a>
          </div>
        </section>

        {/* The spine */}
        <section className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-20 lg:px-8">
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-2xl border border-ag-border bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-full bg-ag-600 text-base font-bold text-white">{s.n}</span>
                  <s.icon size={22} className="text-ag-400" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-ag-ink">{s.t}</h3>
                <p className="mt-1 text-sm text-ag-body">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 1. Set up */}
        <Section
          id="setup"
          surface
          eyebrow="Step 1 · Set up"
          title="Map your farm the way it actually runs"
          lead="A short setup wizard captures your structure once. Everything you log later hangs off it."
        >
          <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl border border-ag-border bg-white p-6 md:p-8">
              <p className="text-sm font-semibold uppercase tracking-wide text-ag-600">Your hierarchy</p>
              <ol className="mt-4 space-y-3">
                {[
                  { icon: Building2, t: 'Farm location', d: 'The site or farm, your top level.' },
                  { icon: Layers, t: 'Infrastructure', d: 'The houses, pens, ponds, or plots inside it.' },
                  { icon: Boxes, t: 'Production units', d: 'The flocks, herds, batches, or crops being managed.' },
                  { icon: Boxes, t: 'Inventory', d: 'Feed, drugs, and supplies tied to each unit.' },
                ].map((row, i) => (
                  <li key={row.t} className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ag-subtle text-ag-600"><row.icon size={18} /></span>
                    <div>
                      <span className="font-bold text-ag-ink">{row.t}</span>
                      <span className="ml-2 text-sm text-ag-body">{row.d}</span>
                    </div>
                    {i < 3 && <span aria-hidden className="ml-auto hidden text-ag-400 sm:block">↓</span>}
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-col gap-4">
              <Card icon={Wrench} t="Setup wizard" d="A guided flow walks you through locations, infrastructure, units, and your first workers in a few minutes." />
              <Card icon={Upload} t="Bring your records" d="Already keep records in a spreadsheet? The import wizard loads your existing data so you start where you are." />
            </div>
          </div>
        </Section>

        {/* 2. Roles */}
        <Section
          id="roles"
          eyebrow="Step 2 · Team & roles"
          title="Give everyone exactly the access they need"
          lead="Five roles, from full control to read only. People only ever see the units they are assigned to."
        >
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ROLES.map((r) => (
              <article key={r.name} className="flex flex-col rounded-2xl border border-ag-border bg-white p-5">
                <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-bold ${r.accent}`}>{r.name}</span>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-ag-body">{r.scope}</p>
                <ul className="mt-3 space-y-2 text-sm text-ag-body">
                  {r.can.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <Check size={15} className="mt-0.5 shrink-0 text-ag-600" />{c}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card icon={UserPlus} t="Invite your team" d="Send an invite from the Team page. Each person joins, lands in their own view, and starts on their phone." />
            <Card icon={Users} t="Assign locations & units" d="Scope managers to locations and supervisors or workers to specific houses, so access matches responsibility." />
            <Card icon={Eye} t="View as any member" d="Owners can preview the app exactly as a worker or manager sees it, to confirm their access before they log in." />
          </div>
        </Section>

        {/* 3. Log daily */}
        <Section
          id="daily"
          surface
          eyebrow="Step 3 · Log daily"
          title="A few taps a day, from everyone's phone"
          lead="Capturing data is the habit the whole system runs on, so we made it fast, guided, and hard to forget."
        >
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LOGGING.map((c) => <Card key={c.t} {...c} />)}
          </div>
        </Section>

        {/* 4. Health */}
        <Section
          id="health"
          eyebrow="Step 4 · Health records"
          title="Keep every flock and herd on schedule"
          lead="Vaccinations, treatments, and withdrawal periods, tracked per batch so your records stay clean and compliant."
        >
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HEALTH.map((c) => <Card key={c.t} {...c} />)}
          </div>
        </Section>

        {/* 5. Roll up: dashboard, reports, alerts */}
        <Section
          id="reports"
          surface
          eyebrow="Step 5 · See it roll up"
          title="Every entry becomes insight automatically"
          lead="No spreadsheets to maintain. The dashboard, reports, and alerts update themselves as data comes in."
        >
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            <Card icon={BarChart3} t="Live dashboard" d="Your key numbers and an alert badge the moment you open the app, across every location." />
            <Card icon={FileText} t="Configurable reports" d="Build the report you need and export it as PDF or CSV for a bank, buyer, or partner." />
            <Card icon={Bell} t="Smart alerts" d="The alert engine watches for mortality spikes, low stock, and overdue health events, and pushes you a notification." />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {REPORTS.map((r) => (
              <article key={r.t} className="rounded-2xl border border-ag-border bg-white p-6">
                <h3 className="font-bold text-ag-ink">{r.t}</h3>
                <p className="mt-1 text-sm text-ag-body">{r.d}</p>
              </article>
            ))}
          </div>
        </Section>

        {/* 6. Money & people */}
        <Section
          id="money"
          eyebrow="Built in · Money & people"
          title="The business side, built in"
          lead="Sales, expenses, invoices, labour, and payroll all live beside your production, so profit is never a guess."
        >
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MONEY.map((c) => <Card key={c.t} {...c} />)}
            <Card icon={Lightbulb} t="Decision tools" d="Built in calculators and decision support turn your numbers into clear next moves." />
          </div>
        </Section>

        {/* 7. Offline & sync */}
        <Section
          id="offline"
          surface
          eyebrow="Anywhere"
          title="Works with no signal, syncs when you are back"
          lead="Farms are not always online. AgriManagerX is built offline first so the work never stops."
        >
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Card icon={WifiOff} t="Offline first" d="Install it to your phone and keep logging with no connection. Your data is stored safely on the device." />
            <Card icon={RefreshCw} t="Automatic sync" d="The moment you are back online, changes sync to the cloud and across every device on your farm." />
            <Card icon={ShieldAlert} t="Backed up" d="A clear sync status and account backup keep your records safe, so nothing is lost if a phone is." />
          </div>
        </Section>

        {/* Final CTA */}
        <section aria-labelledby="hiw-cta" className="mx-auto max-w-7xl px-4 pb-20 md:px-6 lg:px-8">
          <div className="hero-sky relative isolate overflow-hidden rounded-3xl px-6 py-20 text-center md:py-28">
            <h2 id="hiw-cta" className="mx-auto max-w-2xl text-balance text-display-md font-bold tracking-tight text-ag-ink">
              See it running on your own farm.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-lg text-ag-body">
              Set up in minutes on the free plan, then invite your team. No credit card needed.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="/auth/signup" className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ag-600 px-7 text-base font-semibold text-white hover:bg-ag-700 sm:w-auto">
                Get Started Free <ArrowRight size={18} />
              </a>
              <a href="/contact" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-ag-200 bg-white/70 px-7 text-base font-semibold text-ag-ink hover:bg-white sm:w-auto">
                Talk to us
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

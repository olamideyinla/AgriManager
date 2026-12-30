import { ArrowRight, Star, Bell, Search } from 'lucide-react'
import { AnimatedNumber } from './AnimatedNumber'

const KPIS = [
  { label: 'Eggs Collected Today', value: '2,840', delta: '+12 More than yesterday', up: true },
  { label: 'This Month Profit', value: '₦2,400,000', delta: '+8.4% Increase from last month', up: true },
  { label: 'Cost Per Egg', value: '₦85', delta: '₦3 Lower than last month', up: true },
  { label: 'Mortality Today', value: '3 birds', delta: '2 Fewer than yesterday', up: true },
  { label: 'Feed Used Today', value: '365 kg', delta: '5 kg Less than yesterday', up: true },
]

const CHIPS = [
  { label: 'Poultry', color: 'bg-code-amber', pos: 'left-2 top-[44%] md:left-10' },
  { label: 'Fish', color: 'bg-code-sky', pos: 'right-2 top-[44%] md:right-10' },
  { label: 'Livestock', color: 'bg-code-coral', pos: 'left-2 top-[66%] md:left-20' },
  { label: 'Crops', color: 'bg-code-green', pos: 'right-2 top-[66%] md:right-20' },
]

function DashboardMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-appc-line bg-white text-left shadow-2xl shadow-ag-900/10">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-44 shrink-0 border-r border-appc-line p-3 sm:block">
          <div className="mb-4 flex items-center gap-1.5 px-1 text-[0.8125rem] font-bold text-appc-ink">
            <span aria-hidden>🌾</span> AgriManagerX
          </div>
          <p className="px-1 pb-1 text-[0.625rem] font-semibold uppercase tracking-wide text-appc-faint">General</p>
          {['Dashboard', 'Daily Entry', 'Enterprises', 'Inventory'].map((i, n) => (
            <div key={i} className={`mb-0.5 rounded-md px-2 py-1.5 text-[0.75rem] ${n === 0 ? 'bg-ag-subtle font-semibold text-ag-700' : 'text-appc-muted'}`}>{i}</div>
          ))}
          <p className="px-1 pb-1 pt-3 text-[0.625rem] font-semibold uppercase tracking-wide text-appc-faint">Tools</p>
          {['Financials', 'Payroll'].map((i) => (
            <div key={i} className="mb-0.5 rounded-md px-2 py-1.5 text-[0.75rem] text-appc-muted">{i}</div>
          ))}
          <p className="px-1 pb-1 pt-3 text-[0.625rem] font-semibold uppercase tracking-wide text-appc-faint">Support</p>
          {['Settings', 'Reports', 'Help Center'].map((i) => (
            <div key={i} className="mb-0.5 rounded-md px-2 py-1.5 text-[0.75rem] text-appc-muted">{i}</div>
          ))}
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-[0.95rem] font-bold text-appc-ink">Dashboard</p>
              <p className="text-[0.7rem] text-appc-muted">Good morning, Grace. Here is Wanjiku Farm.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1 rounded-md border border-appc-line px-2 py-1 text-[0.65rem] text-appc-faint md:flex"><Search size={11} /> Search</span>
              <Bell size={14} className="text-appc-faint" />
              <span className="grid size-6 place-items-center rounded-full bg-ag-600 text-[0.6rem] font-bold text-white">G</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            {KPIS.map((k) => (
              <div key={k.label} className="rounded-lg border border-appc-line bg-appc-panel p-2.5">
                <p className="truncate text-[0.6rem] text-appc-muted">{k.label}</p>
                <p className="mt-1 text-[0.95rem] font-bold text-appc-ink"><AnimatedNumber value={k.value} /></p>
                <p className="mt-0.5 flex items-center gap-0.5 text-[0.55rem] text-appc-up">▲ {k.delta}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
            <div className="rounded-lg border border-appc-line p-2.5">
              <p className="text-[0.75rem] font-semibold text-appc-ink">Quick Actions</p>
              <p className="mb-2 text-[0.6rem] text-appc-muted">Record work or share results with one tap.</p>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { t: 'Record Production', d: 'Eggs, feed, mortality', bg: 'bg-sky-50', fg: 'text-code-sky' },
                  { t: 'Generate Report', d: 'Share weekly results', bg: 'bg-violet-50', fg: 'text-violet-500' },
                  { t: 'Invite Team', d: 'Add workers by code', bg: 'bg-emerald-50', fg: 'text-code-green' },
                  { t: 'Create Invoice', d: 'Bill your egg buyers', bg: 'bg-amber-50', fg: 'text-code-amber' },
                ].map((a) => (
                  <div key={a.t} className="rounded-md border border-appc-line p-1.5">
                    <span className={`mb-1 grid size-5 place-items-center rounded ${a.bg} ${a.fg} text-[0.55rem]`}>●</span>
                    <p className="text-[0.55rem] font-semibold leading-tight text-appc-ink">{a.t}</p>
                    <p className="text-[0.5rem] leading-tight text-appc-faint">{a.d}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-appc-line p-2.5">
              <p className="text-[0.75rem] font-semibold text-appc-ink">Activity Feed</p>
              <p className="mb-2 text-[0.6rem] text-appc-muted">Latest records from your team.</p>
              {[
                { i: 'G', c: 'bg-ag-600', t: 'Grace recorded today’s eggs', s: '2,840 eggs from 3 houses', a: '2m ago' },
                { i: 'P', c: 'bg-code-coral', t: 'Peter logged feed for House 2', s: '120 kg of layer mash', a: '15m ago' },
                { i: '✓', c: 'bg-code-green', t: 'Task “Clean drinkers” completed', s: 'Checked and signed off', a: '1h ago' },
              ].map((f) => (
                <div key={f.t} className="flex items-start gap-2 border-t border-appc-line py-1.5 first:border-t-0">
                  <span className={`grid size-4 shrink-0 place-items-center rounded-full ${f.c} text-[0.5rem] font-bold text-white`}>{f.i}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.6rem] font-medium text-appc-ink">{f.t}</p>
                    <p className="truncate text-[0.5rem] text-appc-faint">{f.s}</p>
                  </div>
                  <span className="shrink-0 text-[0.5rem] text-appc-faint">{f.a}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="hero-sky relative isolate overflow-hidden px-4 pt-8 text-center md:pt-12"
    >
      {/* clouds */}
      <img src="/newhome/hero/cloud-left.webp" alt="" aria-hidden className="pointer-events-none absolute left-0 top-24 w-1/3 max-w-sm opacity-80" />
      <img src="/newhome/hero/cloud-right.webp" alt="" aria-hidden className="pointer-events-none absolute right-0 top-40 w-1/3 max-w-sm opacity-80" />

      <div className="relative mx-auto max-w-4xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[0.8125rem] font-medium text-ag-ink shadow-sm">
          <span className="flex text-code-amber">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={13} fill="currentColor" strokeWidth={0} />)}</span>
          Rated 4.6/5 by current users
        </span>

        <h1 id="hero-title" className="mx-auto mt-5 max-w-[56rem] text-balance text-[2.1rem] font-bold leading-[1.05] tracking-tight text-ag-ink sm:text-[2.9rem] lg:text-[3.6875rem]">
          Farm Management Software built for <span className="text-ag-600">growing farms in Africa.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-pretty text-[1.0625rem] leading-7 text-ag-body">
          AgriManagerX is the free, offline-first farm management app for poultry, livestock, fish, and crops. One simple platform your whole team can use, even without internet.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href="/auth/signup" className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ag-600 px-7 text-base font-semibold text-white shadow-sm transition-colors hover:bg-ag-700 sm:w-auto">
            Get Started Free <ArrowRight size={18} />
          </a>
          <a href="/contact" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-ag-200 bg-white/70 px-7 text-base font-semibold text-ag-ink transition-colors hover:bg-white sm:w-auto">
            Talk to Sales
          </a>
        </div>

        <p className="mt-4 text-[0.8125rem] text-ag-body/80">No credit card required · Works offline · Free forever plan</p>
      </div>

      {/* mockup + floating chips */}
      <div className="relative mx-auto mt-12 max-w-5xl pb-16 md:mt-16 md:pb-24">
        {CHIPS.map((c) => (
          <span key={c.label} className={`absolute z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[0.8125rem] font-semibold text-ag-ink shadow-md ${c.pos}`}>
            <span className={`size-2 rounded-full ${c.color}`} /> {c.label}
          </span>
        ))}
        <DashboardMock />
      </div>
    </section>
  )
}

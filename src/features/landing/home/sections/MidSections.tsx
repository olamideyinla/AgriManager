import { useState } from 'react'
import {
  ArrowRight, Eye, PiggyBank, WifiOff, Bird, Sprout, Wrench, Package, BarChart3, Smartphone,
  Files, EyeOff, CalendarX, Gauge, TrendingDown, CloudUpload, Bell, LineChart, ListChecks, Landmark,
  Egg, Drumstick, Fish, Beef, Wheat, Calculator, Droplets,
} from 'lucide-react'
import AfricaMap from './AfricaMap'
import { Flag } from './Flag'
import { AnimatedNumber } from '../AnimatedNumber'

// ── Numbers band ────────────────────────────────────────────────────────────────
const STATS = [
  { v: '100+', l: 'Farms' },
  { v: '10', l: 'Countries' },
  { v: '100K+', l: 'Records Logged' },
  { v: '98%', l: 'Offline Reliable' },
]
export function NumbersBand() {
  return (
    <section aria-label="AgriManagerX in numbers" className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20 lg:px-8">
      <div className="grid grid-cols-2 gap-6 rounded-3xl bg-ag-900 px-6 py-8 text-center text-white md:grid-cols-4 md:py-10">
        {STATS.map((s) => (
          <div key={s.l}>
            <p className="text-3xl font-bold tracking-tight md:text-4xl"><AnimatedNumber value={s.v} /></p>
            <p className="mt-1 text-sm text-ag-100">{s.l}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

// ── Benefits ────────────────────────────────────────────────────────────────────
export function Benefits() {
  return (
    <section aria-label="Benefits" className="mx-auto grid max-w-7xl gap-4 px-4 pb-14 md:grid-cols-2 md:px-6 md:pb-20 lg:px-8">
      {/* See everything */}
      <article className="flex flex-col rounded-3xl bg-ag-subtle/60 p-6 md:p-8">
        <Eye className="mb-3 size-7 text-ag-600" />
        <h3 className="text-xl font-bold text-ag-ink">See everything, instantly</h3>
        <p className="mt-2 max-w-md text-ag-body">Every animal, field, and bag of feed, tracked in real time and visible in one dashboard.</p>
        <div className="mt-5 rounded-2xl border border-appc-line bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold text-appc-ink">Wanjiku Farm</p>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-code-green"><span className="size-1.5 rounded-full bg-code-green" /> Live</span>
          </div>
          {[['House 1', '1,120 layers', '950'], ['House 2', '1,100 layers', '935'], ['House 3', '1,120 layers', '955']].map(([h, s, e]) => (
            <div key={h} className="flex items-center justify-between border-t border-appc-line py-2 text-sm first:border-t-0">
              <span className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-lg bg-amber-50 text-code-amber">🥚</span><span><span className="font-medium text-appc-ink">{h}</span><br /><span className="text-xs text-appc-faint">{s}</span></span></span>
              <span className="text-right"><span className="font-bold text-appc-ink">{e}</span><br /><span className="text-xs text-appc-faint">eggs today</span></span>
            </div>
          ))}
        </div>
      </article>

      {/* Stop losing money */}
      <article className="flex flex-col rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ag-border md:p-8">
        <PiggyBank className="mb-3 size-7 text-ag-600" />
        <h3 className="text-xl font-bold text-ag-ink">Stop losing money to guesswork</h3>
        <p className="mt-2 max-w-md text-ag-body">Know your true cost per animal, per field, per season. Decide with numbers, not gut feeling.</p>
        <div className="mt-5 rounded-2xl border border-appc-line bg-appc-panel p-4">
          <div className="flex items-baseline justify-between">
            <p className="text-sm text-appc-muted">Cost per egg</p>
            <p className="text-2xl font-bold text-appc-ink"><AnimatedNumber value="₦85" /></p>
          </div>
          <div className="my-3 h-1.5 w-full rounded-full bg-appc-line" />
          {[['Feed', 'bg-code-amber', '₦58'], ['Labour', 'bg-code-sky', '₦14'], ['Medicine', 'bg-code-coral', '₦8'], ['Other', 'bg-appc-faint', '₦5']].map(([n, c, v]) => (
            <div key={n} className="flex items-center justify-between py-1 text-sm">
              <span className="flex items-center gap-2 text-appc-text"><span className={`size-2 rounded-full ${c}`} />{n}</span>
              <span className="font-medium text-appc-ink"><AnimatedNumber value={v} /></span>
            </div>
          ))}
        </div>
      </article>

      {/* Works where you work */}
      <article className="flex flex-col justify-between gap-5 rounded-3xl bg-ag-900 p-6 text-white md:col-span-2 md:flex-row md:items-center md:p-8">
        <div className="max-w-md">
          <WifiOff className="mb-3 size-7 text-ag-200" />
          <h3 className="text-xl font-bold">Works where you work</h3>
          <p className="mt-2 text-ag-100">Full offline mode. Record in the barn or the back field, and it syncs when you’re back in signal.</p>
        </div>
        <div className="w-full space-y-2 md:max-w-sm">
          {[['Eggs', '935 eggs'], ['Feed', '120 kg'], ['Mortality', '1 bird']].map(([t, s]) => (
            <div key={t} className="flex items-center justify-between rounded-xl bg-ag-800 px-4 py-3">
              <span><span className="font-semibold">{t}</span><br /><span className="text-xs text-ag-100"><AnimatedNumber value={s} /></span></span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ag-600 px-2.5 py-1 text-xs font-medium">✓ Synced</span>
            </div>
          ))}
        </div>
      </article>
    </section>
  )
}

// ── Problem ─────────────────────────────────────────────────────────────────────
const PAINS = [
  { t: 'Records scattered across notebooks, spreadsheets, and memory', icon: Files },
  { t: "Losses you can't see until the end of the season", icon: EyeOff },
  { t: 'Feed ordered late, vaccinations missed, services overdue', icon: CalendarX },
  { t: 'Decisions made blind because the numbers arrive too late', icon: Gauge },
  { t: "Growth that stalls because you can't measure what's working", icon: TrendingDown },
]
const GAINS = [
  { t: 'Record once, see it everywhere, backed up automatically', icon: CloudUpload, bg: 'bg-code-sky/20 text-code-sky' },
  { t: 'Alerts before problems become losses', icon: Bell, bg: 'bg-code-amber/20 text-code-amber' },
  { t: 'Daily records turned into weekly insight, per enterprise', icon: LineChart, bg: 'bg-code-coral/20 text-code-coral' },
  { t: 'Clear tasks for your team instead of verbal instructions', icon: ListChecks, bg: 'bg-white/15 text-white' },
  { t: 'Real numbers for the bank, the buyer, and your next season', icon: Landmark, bg: 'bg-code-green/20 text-code-green' },
]
export function Problem() {
  return (
    <section aria-labelledby="problem-title" className="bg-ag-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
        <h2 id="problem-title" className="max-w-3xl text-balance text-display-md font-bold tracking-tight text-ag-ink">
          Your farm is running you. It should be the other way around.
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-ag-body">
          Growing farms are too big for paper and too complex for spreadsheets. Hard work without visibility means losses nobody sees coming.
        </p>

        <div className="relative mt-12 grid gap-4 md:grid-cols-2 md:gap-6">
          {/* Sound familiar */}
          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ag-border md:p-8">
            <h3 className="text-xl font-bold text-ag-ink">Sound familiar?</h3>
            <ul className="mt-4 divide-y divide-ag-border">
              {PAINS.map((p) => (
                <li key={p.t} className="flex items-start gap-3 py-3.5">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-code-coral/15 text-code-coral"><p.icon size={18} /></span>
                  <span className="text-ag-body">{p.t}</span>
                </li>
              ))}
            </ul>
          </article>

          {/* One operating system */}
          <article className="rounded-3xl bg-ag-700 p-6 text-white md:p-8">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-ag-700"><Sprout size={18} /></span>
              <h3 className="text-xl font-bold leading-snug">AgriManagerX: one operating system for the whole farm</h3>
            </div>
            <ul className="mt-4 divide-y divide-white/10">
              {GAINS.map((g) => (
                <li key={g.t} className="flex items-start gap-3 py-3.5">
                  <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${g.bg}`}><g.icon size={18} /></span>
                  <span className="text-ag-100">{g.t}</span>
                </li>
              ))}
            </ul>
          </article>

          {/* Connecting arrow (desktop) */}
          <span className="absolute left-1/2 top-1/2 hidden size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-code-amber text-white shadow-lg md:grid">
            <ArrowRight size={20} />
          </span>
        </div>

        <p className="mt-10 max-w-3xl text-pretty text-lg text-ag-body">
          Not another app for one corner of the farm, but a single system connecting your animals, your fields, your stores, and your people. Simple enough for every worker. Powerful enough for the owner.
        </p>
      </div>
    </section>
  )
}

// ── Features ────────────────────────────────────────────────────────────────────
const MODULES = [
  { n: '01', t: 'Livestock Management', d: 'Every animal. Every flock. Fully visible.', icon: Bird },
  { n: '02', t: 'Crop & Field Operations', d: 'Plan the season. Run the fields. Measure the harvest.', icon: Sprout },
  { n: '03', t: 'Machinery & Equipment', d: 'Keep machines working. Know what they cost.', icon: Wrench },
  { n: '04', t: 'Inventory & Inputs', d: 'Never run out. Never over-order. Never lose track.', icon: Package },
  { n: '05', t: 'Reporting & KPIs', d: 'Your farm’s numbers. Without the spreadsheet nights.', icon: BarChart3 },
  { n: '06', t: 'Mobile App: Offline-First', d: 'The whole farm in your pocket. Signal or no signal.', icon: Smartphone },
]
const FIELD_STATUS = [
  { t: 'Planting', sub: 'Whole field', v: 'Done', icon: Sprout },
  { t: 'Spraying', sub: 'Whole field', v: 'Friday', icon: Droplets },
  { t: 'Harvest', sub: 'Planned', v: '6 weeks', icon: Wheat },
]

function FieldStatusCard() {
  return (
    <div className="rounded-3xl bg-ag-600 p-4">
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-ag-body">Back field</p>
            <p className="mt-1 text-3xl font-bold text-ag-ink">2 ha</p>
            <p className="text-sm text-ag-body">of maize</p>
          </div>
          <Sprout className="text-ag-600" size={20} />
        </div>
        <div className="mt-4 divide-y divide-ag-border border-t border-ag-border">
          {FIELD_STATUS.map((f) => (
            <div key={f.t} className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-2.5">
                <f.icon size={16} className="shrink-0 text-ag-600" />
                <div>
                  <p className="font-semibold text-ag-ink">{f.t}</p>
                  <p className="text-xs text-ag-body">{f.sub}</p>
                </div>
              </div>
              <span className="text-sm font-semibold text-ag-ink">{f.v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Features() {
  const [active, setActive] = useState(0)
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <h2 id="features-title" className="text-display-md font-bold tracking-tight text-ag-ink">Everything Your <span className="text-ag-600">Farm Needs</span></h2>
          <p className="mt-2 text-lg text-ag-body">Six powerful modules, one simple platform.</p>
          <a href="/features" className="mt-6 inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap rounded-full bg-ag-700 px-7 text-base font-semibold text-white transition-colors hover:bg-ag-800">
            Explore all features <ArrowRight size={16} />
          </a>

          <ul className="mt-10 divide-y divide-ag-border border-t border-ag-border">
            {MODULES.map((m, i) => (
              <li key={m.n}>
                <button
                  onClick={() => setActive(i)}
                  className="flex w-full items-start gap-4 py-4 text-left"
                  aria-expanded={active === i}
                >
                  <span className="text-sm font-semibold text-ag-300">{m.n}</span>
                  <span className="flex-1">
                    <span className={`block font-semibold ${active === i ? 'text-ag-ink' : 'text-ag-body'}`}>{m.t}</span>
                    {active === i && <span className="mt-1 block text-ag-body">{m.d}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <FieldStatusCard />
      </div>
    </section>
  )
}

// ── Enterprise types ────────────────────────────────────────────────────────────
const TYPES = [
  { t: 'Poultry farm management software', icon: Bird, c: 'bg-code-amber/15 text-code-amber' },
  { t: 'Layer farm management software', icon: Egg, c: 'bg-code-sky/15 text-code-sky' },
  { t: 'Broiler farm management software', icon: Drumstick, c: 'bg-code-coral/15 text-code-coral' },
  { t: 'Fish farm management software', icon: Fish, c: 'bg-code-sky/15 text-code-sky' },
  { t: 'Cattle and livestock management software', icon: Beef, c: 'bg-code-coral/15 text-code-coral' },
  { t: 'Pig farm management software', icon: PiggyBank, c: 'bg-pink-100 text-pink-500' },
  { t: 'Crop farm management software', icon: Wheat, c: 'bg-code-green/15 text-code-green' },
  { t: 'Farm accounting software', icon: Calculator, c: 'bg-ag-subtle text-ag-600' },
  { t: 'Farm inventory management software', icon: Package, c: 'bg-code-amber/15 text-code-amber' },
  { t: 'Farm production reporting software', icon: BarChart3, c: 'bg-code-sky/15 text-code-sky' },
]

const CALC_ROWS = [
  ['Eggs produced in the period', '84,000'],
  ['Feed cost', '5,040,000'],
  ['Labour cost', '1,008,000'],
  ['Other cost (meds, energy, packaging)', '1,092,000'],
]

const GUIDES = [
  { cat: 'Poultry Farming', t: 'Reducing Mortality in Broiler Production', icon: Bird, c: 'bg-code-amber/15 text-code-amber' },
  { cat: 'Fish Farming', t: 'Catfish vs Tilapia: Which Should You Farm?', icon: Fish, c: 'bg-code-sky/15 text-code-sky' },
  { cat: 'Crop Farming', t: 'Which of Your Fields Actually Make Money?', icon: Sprout, c: 'bg-code-green/15 text-code-green' },
  { cat: 'Farm Accounting', t: 'Farm Bookkeeping Basics (Without an Accountant)', icon: Calculator, c: 'bg-code-coral/15 text-code-coral' },
]

const COUNTRIES = ['Nigeria', 'Ghana', 'Kenya', 'Uganda', 'Tanzania', 'South Africa']

export function EnterpriseTypes() {
  return (
    <section aria-labelledby="enterprises-title" className="bg-ag-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
        <h2 id="enterprises-title" className="max-w-2xl text-balance text-display-md font-bold tracking-tight text-ag-ink">
          Farm management software for <span className="text-ag-600">every enterprise</span>
        </h2>
        <p className="mt-3 max-w-2xl text-lg text-ag-body">Whatever you keep, there’s a version of AgriManagerX built around it, with the records, costs, and reports that matter for your enterprise.</p>

        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {TYPES.map((t) => (
            <a key={t.t} href="/features" className="inline-flex items-center gap-2 rounded-full border border-ag-border bg-white py-2 pl-2 pr-4 text-sm font-medium text-ag-ink shadow-sm transition-colors hover:border-ag-200 hover:bg-ag-subtle">
              <span className={`grid size-7 place-items-center rounded-full ${t.c}`}><t.icon size={15} /></span> {t.t}
            </a>
          ))}
        </div>

        {/* Calculators + Guides */}
        <div className="mt-12 grid gap-4 lg:grid-cols-2 lg:gap-6">
          {/* Free farm calculators */}
          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ag-border md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-ag-ink">Free farm calculators</h3>
                <p className="mt-1 text-ag-body">FCR, profitability, egg production &amp; more. No sign-up.</p>
              </div>
              <a href="/farm-calculators" aria-label="Open calculators" className="grid size-10 shrink-0 place-items-center rounded-full bg-ag-900 text-white transition-colors hover:bg-ag-800"><ArrowRight size={18} /></a>
            </div>
            <div className="mt-6 grid gap-3 rounded-2xl border border-ag-border p-4 sm:grid-cols-2">
              <div className="space-y-3">
                {CALC_ROWS.map(([l, v]) => (
                  <div key={l}>
                    <p className="text-xs text-ag-body">{l}</p>
                    <div className="mt-1 rounded-lg border border-ag-border bg-ag-surface px-3 py-2 text-sm font-semibold text-ag-ink"><AnimatedNumber value={v} /></div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col justify-center rounded-2xl bg-ag-700 p-5 text-white">
                <p className="text-sm text-ag-100">Cost per crate</p>
                <p className="mt-1 text-3xl font-bold"><AnimatedNumber value="₦2,550" /></p>
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-sm">
                  <div className="flex items-center justify-between"><span className="text-ag-100">Cost per egg</span><span className="font-semibold"><AnimatedNumber value="₦85" /></span></div>
                  <div className="flex items-center justify-between"><span className="text-ag-100">Crates produced</span><span className="font-semibold"><AnimatedNumber value="2,800" /></span></div>
                </div>
              </div>
            </div>
          </article>

          {/* Farming guides */}
          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ag-border md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-ag-ink">Farming guides</h3>
                <p className="mt-1 text-ag-body">Practical how-tos on feed, profit, and record keeping</p>
              </div>
              <a href="/blog" aria-label="Open guides" className="grid size-10 shrink-0 place-items-center rounded-full bg-ag-900 text-white transition-colors hover:bg-ag-800"><ArrowRight size={18} /></a>
            </div>
            <ul className="mt-6 divide-y divide-ag-border rounded-2xl border border-ag-border px-4">
              {GUIDES.map((g) => (
                <li key={g.t}>
                  <a href="/blog" className="flex items-center gap-3 py-3.5 transition-colors hover:text-ag-700">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${g.c}`}><g.icon size={18} /></span>
                    <span>
                      <span className="block text-xs text-ag-body">{g.cat}</span>
                      <span className="block font-semibold text-ag-ink">{g.t}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* Available across Africa */}
        <div className="mt-14 grid items-center gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-display-xs font-bold tracking-tight text-ag-ink">
              Available <span className="text-ag-600">across Africa:</span>
            </h3>
            <div className="mt-6 grid max-w-md grid-cols-2 gap-3 sm:grid-cols-3">
              {COUNTRIES.map((n) => (
                <span key={n} className="inline-flex items-center gap-2 rounded-full border border-ag-border bg-white px-3 py-2 text-sm font-medium text-ag-ink shadow-sm">
                  <Flag country={n} className="size-5 rounded-full ring-1 ring-ag-border" /> {n}
                </span>
              ))}
            </div>
          </div>
          <AfricaMap />
        </div>
      </div>
    </section>
  )
}

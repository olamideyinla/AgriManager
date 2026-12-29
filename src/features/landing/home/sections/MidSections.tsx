import { ArrowRight, Eye, PiggyBank, WifiOff, Bird, Sprout, Wrench, Package, BarChart3, Smartphone } from 'lucide-react'

// ── Numbers band ────────────────────────────────────────────────────────────────
const STATS = [
  { v: '100+', l: 'Farms' },
  { v: '4', l: 'Countries' },
  { v: '100K+', l: 'Records Logged' },
  { v: '98%', l: 'Offline Reliable' },
]
export function NumbersBand() {
  return (
    <section aria-label="AgriManagerX in numbers" className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20 lg:px-8">
      <div className="grid grid-cols-2 gap-6 rounded-3xl bg-ag-900 px-6 py-8 text-center text-white md:grid-cols-4 md:py-10">
        {STATS.map((s) => (
          <div key={s.l}>
            <p className="text-3xl font-bold tracking-tight md:text-4xl">{s.v}</p>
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
        <p className="mt-2 max-w-md text-ag-body">Every animal, field, and bag of feed — tracked in real time, visible in one dashboard.</p>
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
            <p className="text-2xl font-bold text-appc-ink">₦85</p>
          </div>
          <div className="my-3 h-1.5 w-full rounded-full bg-appc-line" />
          {[['Feed', 'bg-code-amber', '₦58'], ['Labour', 'bg-code-sky', '₦14'], ['Medicine', 'bg-code-coral', '₦8'], ['Other', 'bg-appc-faint', '₦5']].map(([n, c, v]) => (
            <div key={n} className="flex items-center justify-between py-1 text-sm">
              <span className="flex items-center gap-2 text-appc-text"><span className={`size-2 rounded-full ${c}`} />{n}</span>
              <span className="font-medium text-appc-ink">{v}</span>
            </div>
          ))}
        </div>
      </article>

      {/* Works where you work */}
      <article className="flex flex-col justify-between gap-5 rounded-3xl bg-ag-900 p-6 text-white md:col-span-2 md:flex-row md:items-center md:p-8">
        <div className="max-w-md">
          <WifiOff className="mb-3 size-7 text-ag-200" />
          <h3 className="text-xl font-bold">Works where you work</h3>
          <p className="mt-2 text-ag-100">Full offline mode. Record in the barn or the back field — it syncs when you’re back in signal.</p>
        </div>
        <div className="w-full space-y-2 md:max-w-sm">
          {[['Eggs', '935 eggs'], ['Feed', '120 kg'], ['Mortality', '1 bird']].map(([t, s]) => (
            <div key={t} className="flex items-center justify-between rounded-xl bg-ag-800 px-4 py-3">
              <span><span className="font-semibold">{t}</span><br /><span className="text-xs text-ag-100">{s}</span></span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ag-600 px-2.5 py-1 text-xs font-medium">✓ Synced</span>
            </div>
          ))}
        </div>
      </article>
    </section>
  )
}

// ── Problem ─────────────────────────────────────────────────────────────────────
export function Problem() {
  return (
    <section aria-labelledby="problem-title" className="bg-ag-surface">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center md:px-6 md:py-24">
        <h2 id="problem-title" className="text-balance text-display-md font-bold tracking-tight text-ag-ink">
          Your farm is running you. It should be the other way around.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-ag-body">
          Growing farms are too big for paper and WhatsApp, but too lean for enterprise software built for the West. AgriManagerX is the simple, offline-first middle ground — built for how farms in Africa and Asia actually run.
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
  { n: '06', t: 'Mobile App — Offline-First', d: 'The whole farm in your pocket. Signal or no signal.', icon: Smartphone },
]
export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 id="features-title" className="text-display-md font-bold tracking-tight text-ag-ink">Everything Your Farm Needs</h2>
          <p className="mt-2 text-lg text-ag-body">Six powerful modules, one simple platform.</p>
        </div>
        <a href="/features" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-ag-200 px-5 py-2.5 text-sm font-semibold text-ag-ink transition-colors hover:bg-ag-subtle">
          Explore all features <ArrowRight size={16} />
        </a>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <article key={m.n} className="group rounded-2xl border border-ag-border bg-white p-6 transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="grid size-11 place-items-center rounded-xl bg-ag-subtle text-ag-600"><m.icon size={20} /></span>
              <span className="text-sm font-semibold text-ag-200">{m.n}</span>
            </div>
            <h3 className="mt-4 text-lg font-bold text-ag-ink">{m.t}</h3>
            <p className="mt-1 text-ag-body">{m.d}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

// ── Enterprise types ────────────────────────────────────────────────────────────
const TYPES = [
  ['Poultry farm management software', '🐔'], ['Layer farm management software', '🥚'],
  ['Broiler farm management software', '🍗'], ['Fish farm management software', '🐟'],
  ['Cattle and livestock management software', '🐄'], ['Pig farm management software', '🐖'],
  ['Crop farm management software', '🌾'], ['Farm accounting software', '💰'],
  ['Farm inventory management software', '📦'], ['Farm production reporting software', '📊'],
]
export function EnterpriseTypes() {
  return (
    <section aria-labelledby="enterprises-title" className="bg-ag-surface">
      <div className="mx-auto max-w-5xl px-4 py-16 text-center md:px-6 md:py-24">
        <h2 id="enterprises-title" className="text-balance text-display-md font-bold tracking-tight text-ag-ink">Farm management software for every enterprise</h2>
        <p className="mx-auto mt-3 max-w-2xl text-lg text-ag-body">Whatever you keep, there’s a version of AgriManagerX built around it — with the records, costs, and reports that matter for your enterprise.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {TYPES.map(([t, e]) => (
            <a key={t} href="/features" className="inline-flex items-center gap-2 rounded-full border border-ag-border bg-white px-4 py-2.5 text-sm font-medium text-ag-ink shadow-sm transition-colors hover:border-ag-200 hover:bg-ag-subtle">
              <span aria-hidden>{e}</span> {t}
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, Minus, TrendingDown, Wallet, Users, Rocket, Landmark, Star } from 'lucide-react'
import { Flag } from './Flag'
import { AnimatedNumber } from '../AnimatedNumber'

// ── How it works ────────────────────────────────────────────────────────────────
const STEPS = [
  { n: '1', t: 'Set Up Your Farm', time: '5 min', d: 'Add your enterprises, infrastructure, and workers.', photo: '/newhome/photos/greenhouse.jpg' },
  { n: '2', t: 'Record Daily Production', time: '2 min/day', d: 'Tap a few fields each morning: livestock, feed, harvest.', photo: '/newhome/photos/chickens-feeding.jpg' },
  { n: '3', t: 'See Your Farm Insights', time: 'Ongoing', d: 'Reports, charts, and smart alerts in real time.', photo: '/newhome/photos/crop-field.jpg' },
]
export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 md:px-6 md:py-24 lg:px-8">
      <div className="text-center">
        <h2 className="text-display-md font-bold tracking-tight text-ag-ink">Up and Running in Minutes</h2>
        <p className="mt-2 text-lg text-ag-body">Three simple steps to transform your farm management.</p>
      </div>
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.n} className="overflow-hidden rounded-2xl border border-ag-border bg-white">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-full bg-ag-600 text-base font-bold text-white">{s.n}</span>
                <span className="rounded-full bg-ag-subtle px-2.5 py-1 text-xs font-semibold text-ag-700">{s.time}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-ag-ink">{s.t}</h3>
              <p className="mt-1 text-ag-body">{s.d}</p>
            </div>
            <img src={s.photo} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
          </li>
        ))}
      </ol>
      <div className="mt-8 text-center">
        <a href="/auth/signup" className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-ag-600 px-7 text-base font-semibold text-white transition-colors hover:bg-ag-700">
          Get Started Free <ArrowRight size={18} />
        </a>
      </div>
    </section>
  )
}

// ── Results ─────────────────────────────────────────────────────────────────────
const RESULTS = [
  { t: 'Lower losses', d: 'Catch mortality spikes, feed waste, and missed treatments early.', icon: TrendingDown, photo: '/newhome/photos/chicken-closeup.jpg' },
  { t: 'Better margins', d: 'See cost per unit and cut what isn’t working.', icon: Wallet, photo: '/newhome/photos/tomato-harvest.jpg' },
  { t: 'A team that runs itself', d: 'Clear tasks, clear records, less chasing.', icon: Users, photo: '/newhome/photos/team-digging.jpg' },
  { t: 'Confidence to grow', d: 'Expand knowing your operation can handle it.', icon: Rocket, photo: '/newhome/photos/crop-field.jpg' },
  { t: "A farm that's bankable", d: 'Clean records that lenders, buyers, and partners trust.', icon: Landmark, photo: '/newhome/photos/farmer-hoe.jpg' },
]
export function Results() {
  return (
    <section id="results" className="bg-ag-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-balance text-display-md font-bold tracking-tight text-ag-ink">Farms on AgriManagerX don’t just keep records. They get results.</h2>
          <p className="mt-3 text-lg text-ag-body">This is what it feels like when the farm finally works as one system.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {RESULTS.map((r) => (
            <article key={r.t} className="overflow-hidden rounded-2xl border border-ag-border bg-white">
              <div className="p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-ag-subtle text-ag-600"><r.icon size={20} /></span>
                <h3 className="mt-4 font-bold text-ag-ink">{r.t}</h3>
                <p className="mt-1 text-sm text-ag-body">{r.d}</p>
              </div>
              <img src={r.photo} alt="" className="aspect-[3/4] w-full object-cover" loading="lazy" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Testimonials ────────────────────────────────────────────────────────────────
const QUOTES = [
  {
    q: "I have three poultry houses and a fish pond. Before AgriManagerX, I was running between notebooks and WhatsApp groups trying to keep track. Now my workers enter everything on their phones and I see it all from my office. Last month I discovered my fish pond was actually more profitable than I thought, so I'm expanding it.",
    hl: 'Last month I discovered my fish pond was actually more profitable than I thought, so I\'m expanding it.',
    n: 'Chidi O.', r: 'Mixed farm, 8,000 birds + fish pond · Ibadan, Nigeria', cc: 'Nigeria',
  },
  {
    q: 'For the first time, I actually know my cost per egg. I discovered my second flock was losing money and adjusted my feed supplier.',
    hl: 'For the first time, I actually know my cost per egg.',
    n: 'James M.', r: 'Layer farmer, 10,000 birds · Kiambu, Kenya', cc: 'Kenya',
  },
  {
    q: 'I used to guess how my batches were doing. Now I see the FCR and growth curve update every day. My last batch hit an EPEF of 340.',
    hl: 'My last batch hit an EPEF of 340.',
    n: 'Grace N.', r: 'Broiler farmer · Arusha, Tanzania', cc: 'Tanzania',
  },
]

function Quote({ q, hl }: { q: string; hl: string }) {
  const i = q.indexOf(hl)
  if (i === -1) return <>“{q}”</>
  return (
    <>
      “{q.slice(0, i)}
      <span className="text-ag-600">{hl}</span>
      {q.slice(i + hl.length)}”
    </>
  )
}

export function Testimonials() {
  return (
    <section id="testimonials" className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24 lg:px-8">
      <div className="grid gap-10 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-16">
        <div className="md:sticky md:top-24 md:flex md:h-fit md:flex-col md:justify-end md:self-end">
          <h2 className="text-display-md font-bold tracking-tight text-ag-ink">Farmers Love AgriManagerX</h2>
          <p className="mt-2 text-lg text-ag-body">Real stories from real farms across Africa &amp; Asia</p>
        </div>
        <div className="divide-y divide-ag-border">
          {QUOTES.map((t) => (
            <figure key={t.n} className="py-8 first:pt-0 last:pb-0">
              <div className="flex gap-0.5 text-code-amber">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={16} fill="currentColor" strokeWidth={0} />)}
              </div>
              <blockquote className="mt-3 text-pretty text-xl leading-relaxed text-ag-ink">
                <Quote q={t.q} hl={t.hl} />
              </blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <Flag country={t.cc} className="size-10 shrink-0 rounded-full object-cover ring-1 ring-ag-border" />
                <span>
                  <span className="block font-bold text-ag-ink">{t.n}</span>
                  <span className="block text-sm text-ag-body">{t.r}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Pricing ─────────────────────────────────────────────────────────────────────
const PLANS = [
  { name: 'Free', priceM: '$0', priceY: '$0', sub: 'Forever', cta: 'Start Free', href: '/auth/signup', popular: false,
    features: ['Up to 3 enterprises', 'Daily production tracking', 'Financial entry & dashboard', 'Basic inventory (10 items)', 'Critical alerts', 'CSV export', 'Offline mode', '1 user'] },
  { name: 'Pro', priceM: '$10', priceY: '$100', sub: 'Most Popular', cta: 'Get Pro', href: '/auth/signup?plan=pro', popular: true,
    features: ['Up to 10 enterprises', 'Up to 10 team members', 'Exportable PDF & CSV reports', 'Decision tools & calculators', 'Labor & payroll tracking', 'Full alert suite', 'Unlimited inventory items', 'Batch comparison analysis', 'Accounts receivable'] },
  { name: 'X', priceM: '$1,500', priceY: '$1,500', sub: 'For large operations', cta: 'Contact Us', href: '/contact', popular: false, annual: true,
    features: ['Unlimited enterprises & locations', 'Cross-location dashboard', 'Custom report builder', 'Scheduled email reports', 'Trend forecasting & analysis', 'API access & webhooks', 'Full audit trail', 'Priority support'] },
]
export function Pricing() {
  const [yearly, setYearly] = useState(false)
  return (
    <section id="pricing" className="bg-ag-900 py-16 text-white md:py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="text-center">
          <div className="mb-5 inline-flex items-center gap-1 rounded-full bg-white/10 p-1 text-sm">
            <button onClick={() => setYearly(false)} className={`rounded-full px-4 py-1.5 font-medium transition-colors ${!yearly ? 'bg-white text-ag-900' : 'text-white/80'}`}>Monthly</button>
            <button onClick={() => setYearly(true)} className={`rounded-full px-4 py-1.5 font-medium transition-colors ${yearly ? 'bg-white text-ag-900' : 'text-white/80'}`}>Yearly <span className="text-code-green">−17%</span></button>
          </div>
          <h2 className="text-display-md font-bold tracking-tight">Simple, Transparent Pricing</h2>
          <p className="mt-2 text-lg text-ag-100">Start free. Upgrade when you’re ready.</p>
          <p className="mt-3 inline-block rounded-full bg-ag-600/40 px-3 py-1 text-sm text-ag-100">Launch Offer: 50% Off Your First Year · Prices in USD</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={`flex flex-col rounded-3xl p-6 md:p-8 ${p.popular ? 'bg-white text-ag-ink ring-2 ring-ag-400' : 'bg-ag-800 text-white'}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold">{p.name}</h3>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.popular ? 'bg-ag-subtle text-ag-700' : 'bg-white/10 text-white/80'}`}>{p.sub}</span>
              </div>
              <p className="mt-4 text-4xl font-bold"><AnimatedNumber value={yearly ? p.priceY : p.priceM} /><span className={`text-base font-normal ${p.popular ? 'text-ag-body' : 'text-white/60'}`}>{p.name === 'Free' ? '' : p.annual ? '/yr' : yearly ? '/yr' : '/mo'}</span></p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2"><Check size={16} className={`mt-0.5 shrink-0 ${p.popular ? 'text-ag-600' : 'text-ag-200'}`} />{f}</li>
                ))}
              </ul>
              <a href={p.href} className={`mt-6 inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold transition-colors ${p.popular ? 'bg-ag-600 text-white hover:bg-ag-700' : 'bg-white text-ag-900 hover:bg-ag-50'}`}>{p.cta}</a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── FAQ ─────────────────────────────────────────────────────────────────────────
const FAQS = [
  { q: 'Does it work without internet?', a: 'Yes. AgriManagerX is offline-first. All data is stored locally on your phone and syncs to the cloud whenever you have a connection.' },
  { q: 'What types of farming does it support?', a: 'Poultry (layers & broilers), dairy & beef cattle, fish ponds, and annual/perennial crops. More enterprise types coming soon.' },
  { q: 'How is this different from a spreadsheet?', a: 'AgriManagerX automatically calculates your FCR, production percentages, cost per egg, and profitability, all of which would take hours in Excel. It also works offline on your phone, supports multiple users entering data simultaneously, runs payroll with correct tax deductions, generates professional invoices, and produces bank-ready PDF reports. A spreadsheet does none of that.' },
  { q: 'Is my farm data private and secure?', a: 'Your data is encrypted in transit and at rest. Only you and your authorized team members can access it.' },
  { q: 'Can I export my data?', a: 'Yes. All reports are exportable as PDF or CSV. You own your data and can download it any time.' },
  { q: 'How do I add team members?', a: 'From the More menu → Team. Send an invite code by SMS or WhatsApp. Workers scan a QR code or enter the code to join your farm.' },
  { q: 'Can my workers enter data on their own phones?', a: 'Yes. On the Pro plan, you create accounts for your workers in the app. Each worker logs in on their own phone, sees only their assigned houses or ponds, and enters production data and sales directly. Every entry is timestamped with who recorded it and when. You review everything from your own device, from anywhere.' },
  { q: 'Is this cheaper than hiring an admin assistant?', a: "Significantly. An admin assistant costs ₦50,000 to ₦120,000 per month. AgriManagerX Pro costs ₦15,000 per month (₦120,000 for the full year with the launch discount). That's 80 to 92% cheaper, and unlike an assistant, the app works 24/7, never makes calculation errors, cannot collude with workers to falsify records, and your data never walks out the door if someone resigns." },
  { q: 'What happens if I cancel my Pro plan?', a: 'Your data stays intact and you drop back to the Free tier. No data is ever deleted.' },
]
export function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16 md:px-6 md:py-24">
      <h2 className="text-center text-display-md font-bold tracking-tight text-ag-ink">Common Questions</h2>
      <div className="mt-8 divide-y divide-ag-border rounded-2xl border border-ag-border bg-white">
        {FAQS.map((f, i) => (
          <div key={f.q}>
            <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left md:px-6">
              <span className="font-semibold text-ag-ink">{f.q}</span>
              {open === i ? <Minus size={18} className="shrink-0 text-ag-600" /> : <ChevronDown size={18} className="shrink-0 text-ag-body" />}
            </button>
            {open === i && <p className="px-5 pb-5 text-ag-body md:px-6">{f.a}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}

// ── Final CTA ───────────────────────────────────────────────────────────────────
export function FinalCTA() {
  return (
    <section aria-labelledby="get-started-title" className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
      <div className="hero-sky relative isolate overflow-hidden rounded-3xl px-6 py-20 text-center md:py-28">
        <h2 id="get-started-title" className="mx-auto max-w-2xl text-balance text-display-md font-bold tracking-tight text-ag-ink">Your farm has outgrown the notebook.</h2>
        <p className="mx-auto mt-3 max-w-xl text-lg text-ag-body">Join farms across Africa and Asia running smarter, more profitable operations, for free.</p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href="/auth/signup" className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ag-600 px-7 text-base font-semibold text-white hover:bg-ag-700 sm:w-auto">Get Started Free <ArrowRight size={18} /></a>
          <a href="/contact" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-ag-200 bg-white/70 px-7 text-base font-semibold text-ag-ink hover:bg-white sm:w-auto">Talk to Sales</a>
        </div>
      </div>
    </section>
  )
}


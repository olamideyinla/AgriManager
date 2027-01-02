import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { LandingNav } from '../landing/components/LandingNav'
import { LandingFooter } from '../landing/components/LandingFooter'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { PartnerEarningsCalculator } from './PartnerEarningsCalculator'
import { CURRENCY_MAP, FIRST_YEAR_DISCOUNT } from '../../core/config/currencies'
import {
  DollarSign, Users, TrendingUp, ChevronDown, ChevronUp,
  Briefcase, Leaf, HandshakeIcon, GraduationCap,
  UserPlus, Building2, Landmark, Globe2, ArrowRight,
} from 'lucide-react'

const PRO = CURRENCY_MAP.DEFAULT.pro
const FIRST_YEAR_MONTHLY = PRO.monthly * FIRST_YEAR_DISCOUNT
const FIRST_YEAR_ANNUAL  = PRO.annual * FIRST_YEAR_DISCOUNT

// ── Partnership categories ──────────────────────────────────────────────────

interface Category {
  id: string
  icon: ReactNode
  title: string
  tagline: string
  description: string
  examples: string[]
  ctaLabel: string
  ctaPath: string
}

const CATEGORIES: Category[] = [
  {
    id: 'referral',
    icon: <UserPlus size={24} />,
    title: 'Referral Partners',
    tagline: 'For individuals',
    description: 'Introduce farmers you already know to AgriManagerX and earn recurring commissions for as long as they stay subscribed.',
    examples: ['Agrovets & feed dealers', 'Extension officers', 'Farm consultants'],
    ctaLabel: 'Apply as an Individual',
    ctaPath: '/partners/apply',
  },
  {
    id: 'business',
    icon: <Building2 size={24} />,
    title: 'Business Partners',
    tagline: 'For agricultural businesses',
    description: 'Introduce AgriManagerX to your existing customer base and earn exactly the same standard commissions as individual partners — under one business account you can manage with your team.',
    examples: ['Input suppliers', 'Equipment dealers', 'Agri-finance providers'],
    ctaLabel: 'Register Your Business',
    ctaPath: '/partners/apply/business',
  },
  {
    id: 'institutional',
    icon: <Landmark size={24} />,
    title: 'Institutional Partners',
    tagline: 'For organisations with farmer networks',
    description: 'Bring AgriManagerX to a larger farmer network through individually negotiated terms — commissions, sponsored subscriptions, or organisation-level pricing, tailored to your programme.',
    examples: ['Cooperatives & farmer associations', 'NGOs & development programmes', 'Agricultural universities'],
    ctaLabel: 'Explore Institutional Partnerships',
    ctaPath: '/partners/institutional',
  },
  {
    id: 'strategic',
    icon: <Globe2 size={24} />,
    title: 'Strategic Partners',
    tagline: 'For deeper commercial collaboration',
    description: 'Explore distribution agreements, technology integrations, co-marketing, or other mutually agreed arrangements beyond standard referrals.',
    examples: ['Distribution networks', 'Technology integrations', 'Co-marketing partners'],
    ctaLabel: 'Start a Strategic Conversation',
    ctaPath: '/partners/strategic',
  },
]

function CategoryCard({ category }: { category: Category }) {
  const navigate = useNavigate()
  return (
    <div id={category.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col">
      <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
        {category.icon}
      </div>
      <p className="text-xs font-bold text-primary-600 uppercase tracking-wide mb-1">{category.tagline}</p>
      <h3 className="font-bold text-gray-900 text-lg mb-2">{category.title}</h3>
      <p className="text-sm text-gray-500 leading-relaxed mb-4 flex-1">{category.description}</p>
      <ul className="space-y-1 mb-5">
        {category.examples.map(ex => (
          <li key={ex} className="text-xs text-gray-400 flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-gray-300" /> {ex}
          </li>
        ))}
      </ul>
      <button
        onClick={() => navigate(category.ctaPath)}
        className="flex items-center justify-center gap-1.5 bg-primary-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-primary-700 transition-colors"
      >
        {category.ctaLabel} <ArrowRight size={14} />
      </button>
    </div>
  )
}

// ── FAQ ───────────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: 'Do I need to be a tech expert?',
    a: 'No. If you can use WhatsApp, you can demonstrate AgriManagerX. We walk you through the demo in your onboarding call.',
  },
  {
    q: 'How and when do I get paid?',
    a: 'Commissions are calculated on the 1st of each month for the previous month\'s confirmed subscriptions. Payment is made by the 15th via bank transfer, M-Pesa, MTN MoMo, or PayPal. Minimum payout is $20.',
  },
  {
    q: 'What if a farmer contacts AgriManagerX directly after I introduced them?',
    a: 'As long as they signed up using your referral link at any point, the commission is yours.',
  },
  {
    q: 'What if a farmer I referred cancels and re-subscribes later?',
    a: 'If they re-subscribe within 6 months, you still earn the commission. After 6 months, the referral may be claimed by another partner.',
  },
  {
    q: 'Is the commission taxable?',
    a: 'In most countries, yes. You are responsible for declaring commission income per your local tax laws. We provide a monthly earnings statement you can use for your records.',
  },
  {
    q: 'Do Business Partners earn a different commission rate?',
    a: 'No — Business Partners earn exactly the same 20% initial / 10% renewal commission as individual Referral Partners. The only difference is registering under a business account you can manage with your team.',
  },
  {
    q: 'What happens after I submit an Institutional or Strategic enquiry?',
    a: 'Our team reviews every enquiry and reaches out directly to discuss terms — these partnerships are individually negotiated, so there is no standard commission rate or automatic approval.',
  },
]

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left bg-white hover:bg-gray-50 transition-colors"
      >
        <span className="font-medium text-gray-900 text-sm pr-4">{q}</span>
        {open ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-4 pt-1 bg-gray-50 text-sm text-gray-600 leading-relaxed">
          {a}
        </div>
      )}
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function LandingPartnersPage() {
  const navigate = useNavigate()
  usePageMeta(
    'Become a Partner — AgriManagerX',
    'Individual, business, institutional, and strategic partnership opportunities with AgriManagerX — earn recurring commissions or negotiate a tailored agreement.'
  )

  const scrollToCategories = () => {
    document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' })
  }
  const scrollToInstitutional = () => {
    document.getElementById('institutional')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="bg-white">
      <LandingNav ctaTo="/partners/apply" />

      {/* ── Hero ── */}
      <section className="pt-28 pb-20 px-4 bg-gradient-to-br from-primary-700 to-primary-900 text-white text-center">
        <div className="max-w-3xl mx-auto">
          <span className="inline-block bg-accent/20 text-accent text-xs font-bold px-3 py-1 rounded-full mb-5 uppercase tracking-wide">
            Partner Program
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-4">
            Grow Your Agricultural Network. Grow With AgriManagerX.
          </h1>
          <p className="text-lg text-primary-200 mb-8 max-w-xl mx-auto">
            Help farmers manage their agricultural businesses better while creating new revenue opportunities for your business, professional network or organisation.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={scrollToCategories}
              className="bg-accent text-primary-900 font-bold px-8 py-3.5 rounded-xl hover:bg-accent/90 transition-colors text-base w-full sm:w-auto"
            >
              Become a Partner
            </button>
            <button
              onClick={scrollToInstitutional}
              className="border border-white/40 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors text-base w-full sm:w-auto"
            >
              Explore Institutional Partnerships
            </button>
          </div>
          <p className="text-xs text-primary-300 mt-4">No upfront cost · Global from day one · Approved in 3 business days</p>
          <p className="text-xs text-primary-300 mt-2">
            Already a partner?{' '}
            <button onClick={() => navigate('/partners/signin')} className="underline hover:text-white">Sign in to your portal →</button>
          </p>
        </div>
      </section>

      {/* ── 4 Partnership Categories ── */}
      <section id="categories" className="py-20 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-3">Partnership Opportunities</h2>
          <p className="text-center text-gray-500 mb-12 text-sm max-w-2xl mx-auto">
            Whether you're an individual, a business, an institution, or looking for a deeper strategic relationship — there's a partnership path built for you.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORIES.map(c => <CategoryCard key={c.id} category={c} />)}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-3">How the Programme Works</h2>
          <p className="text-center text-gray-500 mb-12 text-sm">For Referral and Business partners — Institutional and Strategic partnerships follow a direct conversation with our team instead.</p>
          <div className="grid sm:grid-cols-4 gap-6">
            {[
              { step: '1', icon: '📋', title: 'Apply', desc: 'Fill out the short partner application. We review and approve within 3 business days.' },
              { step: '2', icon: '✅', title: 'Get Approved', desc: 'Receive your unique referral link, WhatsApp script, and access to the partner dashboard.' },
              { step: '3', icon: '🔗', title: 'Share Your Link', desc: 'Send your link to farmers via WhatsApp, in-person demos, or any channel you prefer.' },
              { step: '4', icon: '💰', title: 'Earn Monthly', desc: 'Earn 20% commission on every Pro signup. 10% every time they renew. Paid monthly.' },
            ].map(s => (
              <div key={s.step} className="bg-gray-50 rounded-2xl p-5 shadow-sm text-center">
                <div className="text-3xl mb-3">{s.icon}</div>
                <div className="text-xs font-bold text-primary-600 uppercase tracking-wide mb-1">Step {s.step}</div>
                <h3 className="font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Commission Table + Calculator ── */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-3">Commission &amp; Earnings</h2>
          <p className="text-center text-gray-500 mb-10 text-sm">Clear, transparent commissions — identical for Referral and Business partners. No caps, no hidden rules.</p>

          {/* Standard rates — read live from the pro-plan pricing config, never hardcoded */}
          <div className="overflow-x-auto mb-10">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-primary-700 text-white">
                  <th className="text-left px-4 py-3 rounded-tl-xl">Sale Type</th>
                  <th className="text-right px-4 py-3 rounded-tr-xl">Your Commission</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { type: `Pro Monthly (from $${FIRST_YEAR_MONTHLY.toFixed(0)}/mo first year)`, commission: `20% = $${(FIRST_YEAR_MONTHLY * 0.2).toFixed(2)} per month per active subscriber` },
                  { type: `Pro Annual (from $${FIRST_YEAR_ANNUAL.toFixed(0)}/yr first year)`, commission: `20% = $${(FIRST_YEAR_ANNUAL * 0.2).toFixed(0)} upfront per subscription sold` },
                  { type: 'Every renewal thereafter', commission: `10% recurring (based on the standard $${PRO.monthly}/mo or $${PRO.annual}/yr price) as long as the farmer stays subscribed` },
                ].map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-3 text-gray-700">{row.type}</td>
                    <td className="px-4 py-3 text-right font-semibold text-primary-700">{row.commission}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Volume bonuses */}
          <h3 className="font-bold text-gray-900 mb-4 text-center">Volume Bonuses — Earn More as You Grow</h3>
          <div className="overflow-x-auto mb-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-amber-500 text-white">
                  <th className="text-left px-4 py-3 rounded-tl-xl">Active Pro Subscribers Referred</th>
                  <th className="text-right px-4 py-3 rounded-tr-xl">Bonus</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { range: '10 – 24',  bonus: '+5% on every new sale, permanently' },
                  { range: '25 – 49',  bonus: '+10% on every new sale + "Silver Partner" badge, permanently' },
                  { range: '50+',      bonus: '+15% on every new sale + "Gold Partner" badge + priority support, permanently' },
                ].map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-amber-50'}>
                    <td className="px-4 py-3 text-gray-700 font-semibold">{row.range}</td>
                    <td className="px-4 py-3 text-right text-amber-700 font-medium">{row.bonus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-primary-50 border border-primary-200 rounded-2xl p-5 text-sm text-primary-800 mb-10">
            <strong>Example:</strong> You sign up a poultry farm on the Pro Annual plan in Month 1. You earn <strong>${(FIRST_YEAR_ANNUAL * 0.2).toFixed(0)} upfront</strong>. When they renew next year at the standard price, you earn <strong>${(PRO.annual * 0.1).toFixed(0)}</strong> (10%) — every year after that, too. Once you've referred 25 active Pro subscribers in total, every new sale from then on earns an extra <strong>10%</strong> — permanently, even if that count later changes.
          </div>

          <PartnerEarningsCalculator />
        </div>
      </section>

      {/* ── Who It's For ── */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-3">Who Becomes a Referral Partner?</h2>
          <p className="text-center text-gray-500 mb-10 text-sm">Anyone with a relationship with the farming community.</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: <Leaf size={22} />, label: 'Agrovets & Feed Dealers' },
              { icon: <GraduationCap size={22} />, label: 'Extension Officers' },
              { icon: <Users size={22} />, label: 'Coop Society Leaders' },
              { icon: <Briefcase size={22} />, label: 'Farm Consultants' },
              { icon: <HandshakeIcon size={22} />, label: 'NGO Field Officers' },
              { icon: <GraduationCap size={22} />, label: 'Agri Graduates' },
              { icon: <DollarSign size={22} />, label: 'Rural Bank Officers' },
              { icon: <TrendingUp size={22} />, label: 'Anyone with Farm Networks' },
            ].map((item, i) => (
              <div key={i} className="bg-gray-50 rounded-xl p-4 flex flex-col items-center text-center gap-2 shadow-sm">
                <div className="text-primary-600">{item.icon}</div>
                <span className="text-xs font-medium text-gray-700">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Partner Toolkit ── */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-3">Partner Resources</h2>
          <p className="text-center text-gray-500 mb-10 text-sm">Everything you need to close deals confidently.</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { icon: '🔗', title: 'Unique Referral Link', desc: 'Every signup through your link is tracked to you automatically.' },
              { icon: '📊', title: 'Partner Dashboard', desc: 'See your referrals, conversion status, and earnings in real time.' },
              { icon: '💬', title: 'WhatsApp Pitch Script', desc: 'A short, conversational message you can send to farmers instantly.' },
              { icon: '📱', title: 'Demo Walk-through Guide', desc: 'A simple 5-minute script to show the app on a phone — no tech skills needed.' },
              { icon: '📄', title: 'Farmer Flyer (PDF)', desc: 'Printable one-pager in English + local language (Yoruba, Swahili, Twi, Hausa).' },
              { icon: '🎁', title: '30-Day Free Trial Link', desc: 'Give any farm a full 30-day Pro trial at no cost to close the deal.' },
            ].map((item, i) => (
              <div key={i} className="flex gap-4 items-start p-5 bg-white rounded-xl">
                <span className="text-2xl">{item.icon}</span>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1 text-sm">{item.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="py-20 px-4 bg-white">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-10">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((faq, i) => <FAQItem key={i} {...faq} />)}
          </div>
        </div>
      </section>

      {/* ── Bottom CTA ── */}
      <section className="py-20 px-4 bg-primary-700 text-white text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="text-3xl font-extrabold mb-3">Ready to Start?</h2>
          <p className="text-primary-200 mb-8">Pick the partnership path that fits you — individual application takes 5 minutes, institutional and strategic enquiries get a direct reply from our team.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={scrollToCategories}
              className="bg-accent text-primary-900 font-bold px-8 py-3.5 rounded-xl hover:bg-accent/90 transition-colors text-base w-full sm:w-auto"
            >
              View Partnership Options
            </button>
            <button
              onClick={() => navigate('/partners/signin')}
              className="border border-white/40 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors text-base w-full sm:w-auto"
            >
              Sign In to Portal
            </button>
          </div>
          <p className="text-xs text-primary-300 mt-6">
            Questions? Email <a href="mailto:support@agrimanagerx.com" className="underline">support@agrimanagerx.com</a>
          </p>
        </div>
      </section>

      <LandingFooter />
    </div>
  )
}

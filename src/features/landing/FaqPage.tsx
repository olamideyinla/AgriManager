import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { LandingLayout } from './components/LandingLayout'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { trackEvent } from '../../shared/utils/analytics'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

/**
 * Comprehensive, factual FAQ resource for AEO / AI search.
 *
 * Every answer is grounded in real, verifiable product facts (the same ones the
 * pricing page, feature pages, and SoftwareApplication schema state). No
 * features are invented and no statistics are fabricated. Answers are written
 * "answer-first" (a direct sentence up front) because that is the form answer
 * engines quote. The grouped Q&A is also emitted as FAQPage structured data from
 * the same source array, so the markup and the schema can never drift.
 */
type Faq = { q: string; a: string }
type FaqGroup = { heading: string; faqs: Faq[] }

const GROUPS: FaqGroup[] = [
  {
    heading: 'About AgriManagerX',
    faqs: [
      {
        q: 'What is AgriManagerX?',
        a: 'AgriManagerX is offline-first farm management software for small and mid-size farms. It lets you record daily production, feed, mortality, inventory, and finances from a mobile app that works without internet and syncs when you are back online, then turns those records into live cost and profit figures per enterprise.',
      },
      {
        q: 'Who is AgriManagerX for?',
        a: 'It is built for poultry, layer, broiler, fish, livestock, and crop farmers, as well as commercial farm managers and agricultural cooperatives — particularly growing operations across Africa and other emerging agricultural markets.',
      },
      {
        q: 'What types of farming does AgriManagerX support?',
        a: 'Poultry (layers and broilers), fish and aquaculture (such as catfish and tilapia), cattle (dairy and beef), pigs, and crops. You can run several enterprises side by side and compare them.',
      },
      {
        q: 'How is AgriManagerX different from a spreadsheet?',
        a: 'It automatically calculates feed conversion, production percentages, cost per unit, and profit per enterprise from your daily records — work that is slow and error-prone in a spreadsheet. It also works offline on a phone, supports multiple users entering data at once, runs payroll and invoicing, and produces bank-ready PDF reports.',
      },
    ],
  },
  {
    heading: 'Offline use & devices',
    faqs: [
      {
        q: 'Does AgriManagerX work without internet?',
        a: 'Yes. AgriManagerX is offline-first. Records are stored on your device and sync to the cloud automatically whenever a connection is available, so it keeps working through power cuts and weak network coverage.',
      },
      {
        q: 'What devices does it run on?',
        a: 'It is a mobile-first web app that runs on Android, iOS, and desktop browsers, and can be installed to your home screen like an app. No app-store download is required.',
      },
    ],
  },
  {
    heading: 'Pricing & plans',
    faqs: [
      {
        q: 'Is AgriManagerX free?',
        a: 'Yes, there is a free plan that covers up to three enterprises with full daily tracking, the financial dashboard, and offline use. No credit card is required to start.',
      },
      {
        q: 'What do the paid plans add?',
        a: 'The Pro plan adds team access, PDF reports, payroll, invoicing, batch comparison, and full alerts. The X plan adds unlimited enterprises, multi-farm support, custom reports, and priority support. See the pricing page for current amounts in your local currency.',
      },
      {
        q: 'Can I pay in my local currency?',
        a: 'Yes. Pricing is shown and billed in local currency for supported markets, so the numbers match what you actually plan and spend.',
      },
      {
        q: 'What happens to my data if I downgrade or cancel a paid plan?',
        a: 'Your data stays intact and you return to the free tier. Nothing is deleted, and you can continue recording within the free plan limits.',
      },
    ],
  },
  {
    heading: 'Data, privacy & ownership',
    faqs: [
      {
        q: 'Who owns the data I enter?',
        a: 'You do. Your farm and account data belongs to you, is never sold, and can be exported at any time.',
      },
      {
        q: 'Can I export my records?',
        a: 'Yes. Reports and records can be exported as PDF or CSV, so you can share them with a bank, accountant, or partner, or keep your own copy.',
      },
      {
        q: 'Is my farm data secure?',
        a: 'Data is encrypted in transit and at rest, and only you and the team members you authorise can access your farm. See the privacy policy for full detail.',
      },
    ],
  },
  {
    heading: 'Teams & cooperatives',
    faqs: [
      {
        q: 'Can my workers and I use it at the same time?',
        a: 'Yes. On the paid plans multiple team members can record data at the same time. You invite workers with a code or QR, and entries sync together.',
      },
      {
        q: 'Does AgriManagerX work for agricultural cooperatives or multiple farms?',
        a: 'The X plan supports multiple farms and unlimited enterprises, which suits cooperatives and managers overseeing more than one operation. Contact the team or book a demo to map it to how your group works.',
      },
    ],
  },
  {
    heading: 'Features & getting started',
    faqs: [
      {
        q: 'What can I track and manage in AgriManagerX?',
        a: 'Daily production (eggs, feed, mortality, weight), enterprise records for poultry, fish, cattle, pigs, and crops, farm inventory and inputs, a financial dashboard with cost per unit and profit per enterprise, payroll, invoicing, and PDF/CSV reports.',
      },
      {
        q: 'Do I need to sign up to use the calculators?',
        a: 'No. The free farm calculators (feed conversion ratio, egg production, cost per crate of eggs, profitability, and more) are open tools that need no account.',
      },
      {
        q: 'How do I get started?',
        a: 'Create a free account and add your first enterprise, or book a live demo for a walkthrough set up around a farm like yours. You can start recording the same day.',
      },
    ],
  },
]

export default function FaqPage() {
  const navigate = useNavigate()
  usePageMeta(
    'Frequently Asked Questions | AgriManagerX',
    'Answers to common questions about AgriManagerX farm management software — supported farming types, offline use, pricing, data ownership, teams, and getting started.',
  )

  const allFaqs = GROUPS.flatMap((g) => g.faqs)

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: allFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'FAQ', item: SITE_ORIGIN + '/faq' },
    ],
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, faqSchema]} />

      {/* Header */}
      <section className="pt-32 pb-12 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-700">Home</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-gray-700 font-medium">FAQ</span>
          </nav>
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">
            Frequently asked questions
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 font-body leading-relaxed">
            Straight answers about what AgriManagerX does, how it works offline, what it costs,
            and how your data is handled.
          </p>
        </div>
      </section>

      {/* Groups */}
      <div className="py-12 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-12">
          {GROUPS.map((group) => (
            <section key={group.heading} aria-labelledby={`faq-${group.heading.replace(/\s+/g, '-').toLowerCase()}`}>
              <h2
                id={`faq-${group.heading.replace(/\s+/g, '-').toLowerCase()}`}
                className="font-display text-2xl sm:text-3xl text-gray-900 mb-5"
              >
                {group.heading}
              </h2>
              <div className="space-y-4">
                {group.faqs.map((f) => (
                  <details key={f.q} className="group bg-gray-50 border border-gray-100 rounded-xl px-6 py-4">
                    <summary className="flex items-center justify-between cursor-pointer font-semibold text-gray-900 list-none">
                      <h3 className="text-base font-semibold">{f.q}</h3>
                      <ChevronRight size={18} className="text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0 ml-3" />
                    </summary>
                    <p className="mt-3 text-gray-600 leading-relaxed">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* CTA */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-3xl text-gray-900 mb-4">Still have a question?</h2>
          <p className="text-gray-600 mb-6">
            Ask us directly, or see AgriManagerX running on a farm like yours.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => { trackEvent('CTA Click', { button: 'faq-contact' }); navigate('/contact') }}
              className="bg-primary-600 text-white font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg shadow-primary-200"
            >
              Contact us
            </button>
            <Link
              to="/demo"
              onClick={() => trackEvent('CTA Click', { button: 'faq-demo' })}
              className="border-2 border-primary-200 text-primary-700 font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-50 transition-all text-center"
            >
              Book a demo
            </Link>
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

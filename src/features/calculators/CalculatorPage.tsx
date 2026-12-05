import { useNavigate, useParams, Navigate, Link } from 'react-router-dom'
import { ChevronRight, ArrowRight } from 'lucide-react'
import { LandingLayout } from '../landing/components/LandingLayout'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { trackEvent } from '../../shared/utils/analytics'
import { getCalculator } from './config'
import { CALC_WIDGETS } from './widgets'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

/** Renders one free calculator: interactive widget + crawlable supporting content. */
export default function CalculatorPage({ slug: slugProp }: { slug?: string }) {
  const navigate = useNavigate()
  const params = useParams()
  const slug = slugProp ?? params.slug ?? ''
  const calc = getCalculator(slug)
  const Widget = CALC_WIDGETS[slug]

  usePageMeta(calc?.metaTitle ?? 'Free Farm Calculators — AgriManagerX', calc?.metaDescription)

  if (!calc || !Widget) return <Navigate to="/farm-calculators" replace />

  const url = `${SITE_ORIGIN}/${calc.slug}`

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Farm Calculators', item: SITE_ORIGIN + '/farm-calculators' },
      { '@type': 'ListItem', position: 3, name: calc.keyword, item: url },
    ],
  }
  const appSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: calc.keyword,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    url,
    description: calc.metaDescription,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: calc.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, appSchema, faqSchema]} />

      {/* Hero */}
      <section className="pt-32 pb-10 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-center gap-1.5 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-700">Home</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <Link to="/farm-calculators" className="hover:text-primary-700">Calculators</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-gray-700 font-medium">{calc.emoji}</span>
          </nav>
          <div className="text-center">
            <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">{calc.h1}</h1>
            <p className="text-lg text-gray-600 font-body leading-relaxed">{calc.heroSub}</p>
          </div>
        </div>
      </section>

      {/* Calculator widget */}
      <section className="pb-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="-mt-6 rounded-3xl border border-gray-200 bg-white shadow-xl shadow-gray-200/60 p-6 sm:p-8">
            <Widget />
            <p className="mt-6 text-xs text-gray-400">
              Results update as you type. Figures are estimates for planning — nothing is saved or sent anywhere.
            </p>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="py-10 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-gray-700 leading-relaxed">{calc.intro}</p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 mb-6">How it works</h2>
          <ul className="space-y-3">
            {calc.formula.map((line) => (
              <li key={line} className="flex items-start gap-3 bg-white border border-gray-100 rounded-xl px-5 py-4">
                <span className="text-primary-600 font-bold">→</span>
                <span className="text-gray-700">{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Assumptions */}
      <section className="py-12 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 mb-6">Assumptions</h2>
          <ul className="space-y-2 list-disc pl-5 text-gray-600 leading-relaxed">
            {calc.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Feature CTA — natural link into the matching product */}
      <section className="py-12 bg-earth-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-earth-200 rounded-2xl p-8 shadow-sm">
            <h2 className="font-display text-2xl text-gray-900 mb-3">Stop recalculating. Start tracking.</h2>
            <p className="text-gray-700 leading-relaxed mb-5">
              This calculator gives you a one-off estimate. AgriManagerX keeps these numbers live from your daily
              records — so feed conversion, cost, and profit update themselves as your farm runs.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to={calc.featureLink.to}
                onClick={() => trackEvent('calculator_feature_link', { calc: calc.slug })}
                className="inline-flex items-center gap-2 bg-primary-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-primary-700 transition-all"
              >
                {calc.featureLink.label} <ArrowRight size={18} />
              </Link>
              <button
                onClick={() => {
                  trackEvent('CTA Click', { button: `calc-${calc.slug}-signup` })
                  navigate('/auth/signup')
                }}
                className="inline-flex items-center gap-2 border-2 border-primary-200 text-primary-700 font-semibold px-6 py-3 rounded-xl hover:bg-primary-50 transition-all"
              >
                Get Started Free
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-14 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 text-center mb-10">Frequently asked questions</h2>
          <div className="space-y-4">
            {calc.faqs.map((f) => (
              <details key={f.q} className="group bg-gray-50 border border-gray-100 rounded-xl px-6 py-4">
                <summary className="flex items-center justify-between cursor-pointer font-semibold text-gray-900 list-none">
                  <span>{f.q}</span>
                  <ChevronRight size={18} className="text-gray-400 group-open:rotate-90 transition-transform" />
                </summary>
                <p className="mt-3 text-gray-600 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Related */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-5">Related calculators & solutions</h2>
          <div className="flex flex-wrap gap-3">
            {calc.related.map((r) => (
              <Link
                key={r.to}
                to={r.to}
                className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium px-4 py-2 rounded-full hover:border-primary-300 hover:text-primary-700 transition-colors"
              >
                {r.label}
                <ChevronRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

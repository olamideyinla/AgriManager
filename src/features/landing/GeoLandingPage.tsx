import { useNavigate, useParams, Navigate, Link } from 'react-router-dom'
import { Check, ChevronRight } from 'lucide-react'
import { LandingLayout } from './components/LandingLayout'
import { useScrollReveal } from '../../shared/hooks/useScrollReveal'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { trackEvent } from '../../shared/utils/analytics'
import { getGeoPage } from './config/geoPages'
import { getCurrencyConfig, formatPrice, FIRST_YEAR_DISCOUNT } from '@/core/config/currencies'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

/**
 * Renders a single country landing page from config/geoPages.ts. Local pricing
 * is read synchronously from core/config/currencies.ts (the same source the
 * pricing page uses) so the prerendered HTML shows real local-currency numbers,
 * not a loading placeholder.
 */
export default function GeoLandingPage({ slug: slugProp }: { slug?: string }) {
  const navigate = useNavigate()
  const params = useParams()
  const slug = slugProp ?? params.slug ?? ''
  const page = getGeoPage(slug)

  const entRef = useScrollReveal<HTMLDivElement>()
  const faqRef = useScrollReveal<HTMLDivElement>()

  usePageMeta(page?.metaTitle ?? 'Farm Management Software — AgriManagerX', page?.metaDescription)

  if (!page) return <Navigate to="/features" replace />

  const cfg = getCurrencyConfig(page.countryCode)
  const freeStr = formatPrice(0, cfg)
  const proYear1 = formatPrice(cfg.pro.monthly * FIRST_YEAR_DISCOUNT, cfg)
  const url = `${SITE_ORIGIN}/${page.slug}`

  const goToSignup = (button: string) => {
    trackEvent('CTA Click', { button })
    navigate('/auth/signup')
  }
  const goToContact = (button: string) => {
    trackEvent('CTA Click', { button })
    navigate('/contact')
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: page.country, item: url },
    ],
  }
  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `AgriManagerX — ${page.country}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Android, iOS, Web',
    description: page.metaDescription,
    url,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: cfg.code,
      description: 'Free plan: up to 3 enterprises, full daily tracking, financial dashboard, works offline',
    },
  }
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, softwareSchema, faqSchema]} />

      {/* Hero */}
      <section className="pt-32 pb-16 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-center gap-1.5 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-700">Home</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-gray-700 font-medium">{page.country}</span>
          </nav>

          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white border border-primary-100 text-primary-700 text-sm font-semibold px-3 py-1.5 rounded-full mb-6">
              <span className="text-base">{page.flag}</span>
              <span>{page.country}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">{page.h1}</h1>
            <p className="text-lg sm:text-xl text-gray-600 font-body leading-relaxed mb-8">{page.heroSub}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => goToSignup(`geo-${page.slug}-hero-signup`)}
                className="bg-primary-600 text-white font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg shadow-primary-200"
              >
                Get Started Free
              </button>
              <button
                onClick={() => goToContact(`geo-${page.slug}-hero-demo`)}
                className="border-2 border-primary-200 text-primary-700 font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-50 transition-all"
              >
                Talk to Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="py-12 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-gray-700 leading-relaxed">{page.intro}</p>
        </div>
      </section>

      {/* Enterprises */}
      <section className="py-14 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 mb-8">
            Built for the farms that run {page.country}
          </h2>
          <div ref={entRef} className="reveal grid sm:grid-cols-2 gap-5">
            {page.enterprises.map((e) => (
              <div key={e.name} className="flex items-start gap-4 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <span className="text-3xl flex-shrink-0">{e.emoji}</span>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1 font-body">{e.name}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{e.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Local challenges */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 mb-10">
            The challenges {page.country} farms actually face
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {page.challenges.map((c, i) => (
              <div key={c.title} className="bg-primary-50/50 border border-primary-100 rounded-2xl p-6">
                <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center text-sm font-bold mb-4">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2 font-body">{c.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Worked example */}
      <section className="py-14 bg-earth-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-earth-200 rounded-2xl p-8 shadow-sm">
            <h2 className="font-display text-2xl text-gray-900 mb-4">{page.example.title}</h2>
            <p className="text-gray-700 leading-relaxed">{page.example.body}</p>
          </div>
        </div>
      </section>

      {/* Local pricing */}
      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl text-gray-900 mb-4">Priced for {page.country}, in {cfg.code}</h2>
          <p className="text-gray-600 mb-8">
            Start free — no card. Upgrade to Pro only when the farm is ready.
          </p>
          <div className="grid sm:grid-cols-2 gap-5 max-w-xl mx-auto text-left">
            <div className="border border-gray-200 rounded-2xl p-6">
              <p className="text-sm font-semibold text-gray-500 mb-1">Free</p>
              <p className="text-3xl font-bold text-gray-900 mb-3">{freeStr}</p>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2"><Check size={16} className="text-emerald-500 mt-0.5" /> Up to 3 enterprises</li>
                <li className="flex items-start gap-2"><Check size={16} className="text-emerald-500 mt-0.5" /> Daily tracking & dashboard</li>
                <li className="flex items-start gap-2"><Check size={16} className="text-emerald-500 mt-0.5" /> Works offline</li>
              </ul>
            </div>
            <div className="border-2 border-primary-500 rounded-2xl p-6 bg-primary-50/40">
              <p className="text-sm font-semibold text-primary-700 mb-1">Pro</p>
              <p className="text-3xl font-bold text-gray-900 mb-1">{proYear1}<span className="text-base font-medium text-gray-500">/mo</span></p>
              <p className="text-xs text-gray-500 mb-3">first-year price · billed in {cfg.code}</p>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2"><Check size={16} className="text-emerald-500 mt-0.5" /> Team access & PDF reports</li>
                <li className="flex items-start gap-2"><Check size={16} className="text-emerald-500 mt-0.5" /> Payroll & invoicing</li>
                <li className="flex items-start gap-2"><Check size={16} className="text-emerald-500 mt-0.5" /> Batch comparison & full alerts</li>
              </ul>
            </div>
          </div>
          <Link to="/pricing" className="inline-flex items-center gap-1.5 mt-8 text-primary-700 font-semibold hover:text-primary-800">
            See full pricing <ChevronRight size={16} />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 bg-gray-50">
        <div ref={faqRef} className="reveal max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 text-center mb-10">Frequently asked questions</h2>
          <div className="space-y-4">
            {page.faqs.map((f) => (
              <details key={f.q} className="group bg-white border border-gray-100 rounded-xl px-6 py-4">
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

      {/* Related — internal linking */}
      <section className="py-12 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-5">Explore related solutions</h2>
          <div className="flex flex-wrap gap-3">
            {page.related.map((r) => (
              <Link
                key={r.to}
                to={r.to}
                className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 text-gray-700 text-sm font-medium px-4 py-2 rounded-full hover:border-primary-300 hover:text-primary-700 transition-colors"
              >
                {r.label}
                <ChevronRight size={14} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl sm:text-4xl mb-8">{page.ctaLine}</h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => goToSignup(`geo-${page.slug}-bottom-signup`)}
              className="bg-white text-primary-700 font-bold text-lg px-8 py-4 rounded-xl hover:bg-primary-50 active:scale-[0.98] transition-all shadow-lg"
            >
              Get Started Free
            </button>
            <button
              onClick={() => goToContact(`geo-${page.slug}-bottom-demo`)}
              className="border-2 border-white/50 text-white font-semibold text-lg px-8 py-4 rounded-xl hover:bg-white/10 transition-all"
            >
              Talk to Sales
            </button>
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

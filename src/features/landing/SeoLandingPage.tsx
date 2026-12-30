import { useNavigate, useParams, Navigate, Link } from 'react-router-dom'
import { Check, XCircle, ChevronRight } from 'lucide-react'
import { LandingLayout } from './components/LandingLayout'
import { useScrollReveal } from '../../shared/hooks/useScrollReveal'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { trackEvent } from '../../shared/utils/analytics'
import { getSeoPage } from './config/seoPages'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

/**
 * Renders a single SEO vertical landing page from config/seoPages.ts.
 * Explicit routes pass the slug via props; useParams is a fallback so the
 * component also works if mounted on a param route.
 */
export default function SeoLandingPage({ slug: slugProp }: { slug?: string }) {
  const navigate = useNavigate()
  const params = useParams()
  const slug = slugProp ?? params.slug ?? ''
  const page = getSeoPage(slug)

  const sectionsRef = useScrollReveal<HTMLDivElement>()
  const faqRef = useScrollReveal<HTMLDivElement>()

  usePageMeta(page?.metaTitle ?? 'Farm Management Software — AgriManagerX', page?.metaDescription)

  if (!page) return <Navigate to="/features" replace />

  const url = `${SITE_ORIGIN}/${page.slug}`

  const goToContact = (button: string) => {
    trackEvent('CTA Click', { button })
    navigate('/contact')
  }

  const goToSignup = (button: string) => {
    trackEvent('CTA Click', { button })
    navigate('/auth/signup')
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Features', item: SITE_ORIGIN + '/features' },
      { '@type': 'ListItem', position: 3, name: page.keyword, item: url },
    ],
  }

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `AgriManagerX — ${page.keyword}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Android, iOS, Web',
    description: page.metaDescription,
    url,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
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
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center justify-center gap-1.5 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-700">Home</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <Link to="/features" className="hover:text-primary-700">Features</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-gray-700 font-medium">{page.badge}</span>
          </nav>

          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white border border-primary-100 text-primary-700 text-sm font-semibold px-3 py-1.5 rounded-full mb-6">
              <span>{page.emoji}</span>
              <span>{page.badge}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">{page.h1}</h1>
            <p className="text-lg sm:text-xl text-gray-600 font-body leading-relaxed mb-8">{page.heroSub}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => goToSignup(`seo-${page.slug}-hero-signup`)}
                className="bg-primary-600 text-white font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg shadow-primary-200"
              >
                Get Started Free
              </button>
              <button
                onClick={() => goToContact(`seo-${page.slug}-hero-demo`)}
                className="border-2 border-primary-200 text-primary-700 font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-50 transition-all"
              >
                {page.ctaLabel}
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

      {/* Problem */}
      <section className="py-14 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 mb-8">{page.problemTitle}</h2>
          <ul className="space-y-3">
            {page.problems.map((p) => (
              <li key={p} className="flex items-start gap-3 bg-white border border-red-100 rounded-xl px-5 py-4">
                <XCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                <span className="text-gray-700">{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Solution sections */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mb-12">
            <h2 className="font-display text-3xl text-gray-900 mb-4">{page.solutionTitle}</h2>
            <p className="text-lg text-gray-600 leading-relaxed">{page.solutionIntro}</p>
          </div>
          <div ref={sectionsRef} className="reveal grid md:grid-cols-2 gap-6">
            {page.sections.map((s) => (
              <div key={s.h2} className="bg-primary-50/50 border border-primary-100 rounded-2xl p-6">
                <h3 className="font-semibold text-lg text-gray-900 mb-3 font-body">{s.h2}</h3>
                <p className="text-gray-600 leading-relaxed mb-4">{s.body}</p>
                {s.bullets && (
                  <ul className="space-y-2">
                    {s.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm text-gray-700">
                        <Check size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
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

      {/* FAQ */}
      <section className="py-16 bg-white">
        <div ref={faqRef} className="reveal max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl text-gray-900 text-center mb-10">Frequently asked questions</h2>
          <div className="space-y-4">
            {page.faqs.map((f) => (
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

      {/* Related links — internal linking */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-5">Explore related solutions</h2>
          <div className="flex flex-wrap gap-3">
            {page.related.map((r) => (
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

      {/* CTA */}
      <section className="py-20 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl sm:text-4xl mb-8">{page.ctaLine}</h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => goToSignup(`seo-${page.slug}-bottom-signup`)}
              className="bg-white text-primary-700 font-bold text-lg px-8 py-4 rounded-xl hover:bg-primary-50 active:scale-[0.98] transition-all shadow-lg"
            >
              Get Started Free
            </button>
            <button
              onClick={() => goToContact(`seo-${page.slug}-bottom-demo`)}
              className="border-2 border-white/50 text-white font-semibold text-lg px-8 py-4 rounded-xl hover:bg-white/10 transition-all"
            >
              {page.ctaLabel}
            </button>
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

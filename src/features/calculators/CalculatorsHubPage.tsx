import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { LandingLayout } from '../landing/components/LandingLayout'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { CALCULATORS, CALCULATORS_HUB } from './config'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

/** Hub page listing every free calculator. */
export default function CalculatorsHubPage() {
  usePageMeta(CALCULATORS_HUB.metaTitle, CALCULATORS_HUB.metaDescription)

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Free farm calculators',
    itemListElement: CALCULATORS.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.keyword,
      url: `${SITE_ORIGIN}/${c.slug}`,
    })),
  }
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Farm Calculators', item: `${SITE_ORIGIN}/farm-calculators` },
    ],
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, itemListSchema]} />

      <section className="pt-32 pb-12 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">{CALCULATORS_HUB.h1}</h1>
          <p className="text-lg text-gray-600 font-body leading-relaxed">{CALCULATORS_HUB.heroSub}</p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CALCULATORS.map((c) => (
              <Link
                key={c.slug}
                to={`/${c.slug}`}
                className="group bg-white border border-gray-200 rounded-2xl p-6 hover:border-primary-300 hover:shadow-md transition-all"
              >
                <div className="text-3xl mb-3">{c.emoji}</div>
                <h2 className="font-semibold text-gray-900 mb-2 font-body group-hover:text-primary-700 transition-colors">
                  {c.keyword}
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed mb-3">{c.heroSub}</p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-primary-700">
                  Open calculator <ChevronRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

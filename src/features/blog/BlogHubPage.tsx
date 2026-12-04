import { Link } from 'react-router-dom'
import { LandingLayout } from '../landing/components/LandingLayout'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { ArticleCard } from './ArticleCard'
import { allArticlesNewestFirst, nonEmptyCategories } from './content'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

const META_TITLE = 'Farming Guides & Knowledge Centre | AgriManagerX'
const META_DESC =
  'Practical guides for poultry, fish, livestock, and crop farmers — feed, health, record keeping, profitability, and farm technology. Free, from the AgriManagerX team.'

export default function BlogHubPage() {
  usePageMeta(META_TITLE, META_DESC)

  const categories = nonEmptyCategories()
  const articles = allArticlesNewestFirst()

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE_ORIGIN + '/blog' },
    ],
  }
  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'AgriManagerX Knowledge Centre',
    description: META_DESC,
    url: `${SITE_ORIGIN}/blog`,
    blogPost: articles.map((a) => ({
      '@type': 'BlogPosting',
      headline: a.title,
      url: `${SITE_ORIGIN}/blog/${a.slug}`,
      datePublished: a.datePublished,
      dateModified: a.dateUpdated,
    })),
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, blogSchema]} />

      <section className="pt-32 pb-10 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">Farming Guides & Knowledge Centre</h1>
          <p className="text-lg text-gray-600 font-body leading-relaxed">
            Practical, no-fluff guides for farm owners — written to help you run a more profitable farm, whatever you keep.
          </p>
        </div>
      </section>

      {/* Category chips */}
      <section className="py-8 bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap gap-3 justify-center">
            {categories.map((c) => (
              <Link
                key={c.slug}
                to={`/blog/category/${c.slug}`}
                className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 text-gray-700 text-sm font-medium px-4 py-2 rounded-full hover:border-primary-300 hover:text-primary-700 transition-colors"
              >
                <span>{c.emoji}</span> {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* All articles */}
      <section className="py-14 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

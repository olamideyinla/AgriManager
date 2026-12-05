import { useParams, Navigate, Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { LandingLayout } from '../landing/components/LandingLayout'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { ArticleCard } from './ArticleCard'
import { getCategory, articlesInCategory } from './content'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

export default function CategoryPage({ slug: slugProp }: { slug?: string }) {
  const params = useParams()
  const slug = slugProp ?? params.slug ?? ''
  const category = getCategory(slug)
  const articles = category ? articlesInCategory(category.slug) : []

  usePageMeta(
    category ? `${category.name} Guides & Articles | AgriManagerX` : 'Guides — AgriManagerX',
    category?.description,
  )

  if (!category || articles.length === 0) return <Navigate to="/blog" replace />

  const url = `${SITE_ORIGIN}/blog/category/${category.slug}`
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE_ORIGIN + '/blog' },
      { '@type': 'ListItem', position: 3, name: category.name, item: url },
    ],
  }
  const listSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category.name} guides`,
    description: category.description,
    url,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: articles.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: a.title,
        url: `${SITE_ORIGIN}/blog/${a.slug}`,
      })),
    },
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, listSchema]} />

      <section className="pt-32 pb-12 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-700">Home</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <Link to="/blog" className="hover:text-primary-700">Guides</Link>
          </nav>
          <div className="text-4xl mb-3">{category.emoji}</div>
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-4">{category.name}</h1>
          <p className="text-lg text-gray-600 font-body leading-relaxed">{category.description}</p>
        </div>
      </section>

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

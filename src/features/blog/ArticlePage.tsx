import { useNavigate, useParams, Navigate, Link } from 'react-router-dom'
import { ChevronRight, ArrowRight, Clock } from 'lucide-react'
import { LandingLayout } from '../landing/components/LandingLayout'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { JsonLd } from '../../shared/components/JsonLd'
import { trackEvent } from '../../shared/utils/analytics'
import { getArticle, getCategory, type ArticleBlock } from './content'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z')
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
}

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case 'p':
      return <p className="text-gray-700 leading-relaxed mb-5">{block.text}</p>
    case 'h2':
      return <h2 className="font-display text-2xl sm:text-3xl text-gray-900 mt-10 mb-4">{block.text}</h2>
    case 'h3':
      return <h3 className="font-semibold text-xl text-gray-900 mt-6 mb-3 font-body">{block.text}</h3>
    case 'ul':
      return (
        <ul className="list-disc pl-5 space-y-2 text-gray-700 mb-5">
          {block.items.map((i) => <li key={i}>{i}</li>)}
        </ul>
      )
    case 'ol':
      return (
        <ol className="list-decimal pl-5 space-y-2 text-gray-700 mb-5">
          {block.items.map((i) => <li key={i}>{i}</li>)}
        </ol>
      )
    case 'callout':
      return (
        <div className="my-8 bg-primary-50 border border-primary-100 rounded-2xl p-6">
          <p className="font-semibold text-primary-900 mb-1 font-body">{block.title}</p>
          <p className="text-gray-700 leading-relaxed">{block.text}</p>
          {block.cta && (
            <Link
              to={block.cta.to}
              className="inline-flex items-center gap-1.5 mt-3 font-semibold text-primary-700 hover:text-primary-800"
            >
              {block.cta.label} <ArrowRight size={16} />
            </Link>
          )}
        </div>
      )
  }
}

export default function ArticlePage({ slug: slugProp }: { slug?: string }) {
  const navigate = useNavigate()
  const params = useParams()
  const slug = slugProp ?? params.slug ?? ''
  const article = getArticle(slug)

  usePageMeta(article?.metaTitle ?? 'Farming Guides — AgriManagerX', article?.metaDescription)

  if (!article) return <Navigate to="/blog" replace />

  const category = getCategory(article.category)
  const url = `${SITE_ORIGIN}/blog/${article.slug}`

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE_ORIGIN + '/blog' },
      { '@type': 'ListItem', position: 3, name: category?.name ?? 'Article', item: `${SITE_ORIGIN}/blog/category/${article.category}` },
      { '@type': 'ListItem', position: 4, name: article.title, item: url },
    ],
  }
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.metaDescription,
    mainEntityOfPage: url,
    datePublished: article.datePublished,
    dateModified: article.dateUpdated,
    articleSection: category?.name,
    author: { '@type': 'Organization', name: article.author, url: SITE_ORIGIN },
    publisher: {
      '@type': 'Organization',
      name: 'AgriManagerX',
      logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/icons/icon-512.png` },
    },
    image: `${SITE_ORIGIN}/og-image.png`,
  }

  return (
    <LandingLayout>
      <JsonLd data={[breadcrumbSchema, articleSchema]} />

      {/* Header */}
      <section className="pt-32 pb-10 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-700">Home</Link>
            <ChevronRight size={14} className="text-gray-400" />
            <Link to="/blog" className="hover:text-primary-700">Guides</Link>
            {category && (
              <>
                <ChevronRight size={14} className="text-gray-400" />
                <Link to={`/blog/category/${category.slug}`} className="hover:text-primary-700">{category.name}</Link>
              </>
            )}
          </nav>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-gray-900 leading-tight mb-5">{article.title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <span>By {article.author}</span>
            <span aria-hidden>·</span>
            <span>Updated {formatDate(article.dateUpdated)}</span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1"><Clock size={14} /> {article.readingMinutes} min read</span>
          </div>
        </div>
      </section>

      {/* Body */}
      <article className="py-10 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-gray-500 leading-relaxed border-l-4 border-primary-200 pl-4 mb-8">{article.excerpt}</p>
          {article.body.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </div>
      </article>

      {/* Final CTA */}
      <section className="py-12 bg-earth-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-3xl text-gray-900 mb-4">Put this into practice</h2>
          <p className="text-gray-600 mb-6">AgriManagerX turns daily records into live cost and profit for your farm. Free to start, works offline.</p>
          <button
            onClick={() => {
              trackEvent('CTA Click', { button: `article-${article.slug}-signup` })
              navigate('/auth/signup')
            }}
            className="bg-primary-600 text-white font-semibold text-lg px-8 py-4 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg shadow-primary-200"
          >
            Get Started Free
          </button>
        </div>
      </section>

      {/* Related */}
      <section className="py-12 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-5">Keep reading & related tools</h2>
          <div className="flex flex-wrap gap-3">
            {article.related.map((r) => (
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
    </LandingLayout>
  )
}

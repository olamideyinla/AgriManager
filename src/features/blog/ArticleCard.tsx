import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { getCategory, type Article } from './content'

/** Shared article preview card used on the hub and category pages. */
export function ArticleCard({ article }: { article: Article }) {
  const category = getCategory(article.category)
  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group flex flex-col bg-white border border-gray-200 rounded-2xl p-6 hover:border-primary-300 hover:shadow-md transition-all"
    >
      {category && (
        <span className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-primary-700 bg-primary-50 px-2.5 py-1 rounded-full mb-3">
          <span>{category.emoji}</span> {category.name}
        </span>
      )}
      <h3 className="font-semibold text-lg text-gray-900 mb-2 font-body group-hover:text-primary-700 transition-colors">
        {article.title}
      </h3>
      <p className="text-sm text-gray-500 leading-relaxed mb-4 flex-1">{article.excerpt}</p>
      <span className="inline-flex items-center gap-1 text-xs text-gray-400">
        <Clock size={13} /> {article.readingMinutes} min read
      </span>
    </Link>
  )
}

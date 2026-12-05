import { Link } from 'react-router-dom'
import { ChevronRight, Calculator, BookOpen } from 'lucide-react'
import { SEO_PAGES } from '../config/seoPages'
import { GEO_PAGES } from '../config/geoPages'

/**
 * Homepage internal-linking hub. The homepage carries the most authority on the
 * site, so surfacing the vertical "…-software" pages, country pages, calculators,
 * and guides here (not just in the footer) funnels that authority into the money
 * pages — the single cheapest on-site ranking win.
 */
export function SolutionsByType() {
  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-3xl sm:text-4xl text-gray-900 mb-4">
            Farm management software for every enterprise
          </h2>
          <p className="text-lg text-gray-600 leading-relaxed">
            Whatever you keep, there's a version of AgriManagerX built around it — with the records,
            costs, and reports that matter for your enterprise.
          </p>
        </div>

        {/* Vertical software pages */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SEO_PAGES.map((p) => (
            <Link
              key={p.slug}
              to={`/${p.slug}`}
              className="group flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-primary-300 hover:shadow-sm transition-all"
            >
              <span className="text-2xl flex-shrink-0">{p.emoji}</span>
              <span className="font-medium text-gray-800 group-hover:text-primary-700 transition-colors">
                {p.keyword}
              </span>
              <ChevronRight size={16} className="ml-auto text-gray-300 group-hover:text-primary-500 transition-colors" />
            </Link>
          ))}
        </div>

        {/* Free tools + guides */}
        <div className="grid sm:grid-cols-2 gap-4 mt-8">
          <Link
            to="/farm-calculators"
            className="group flex items-center gap-4 bg-primary-600 text-white rounded-2xl px-6 py-5 hover:bg-primary-700 transition-colors"
          >
            <Calculator size={28} className="flex-shrink-0" />
            <div>
              <p className="font-semibold">Free farm calculators</p>
              <p className="text-sm text-primary-100">FCR, profitability, egg production & more — no sign-up</p>
            </div>
            <ChevronRight size={18} className="ml-auto opacity-70 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link
            to="/blog"
            className="group flex items-center gap-4 bg-white border border-gray-200 rounded-2xl px-6 py-5 hover:border-primary-300 transition-colors"
          >
            <BookOpen size={28} className="flex-shrink-0 text-primary-600" />
            <div>
              <p className="font-semibold text-gray-900">Farming guides</p>
              <p className="text-sm text-gray-500">Practical how-tos on feed, profit, and record keeping</p>
            </div>
            <ChevronRight size={18} className="ml-auto text-gray-300 group-hover:text-primary-500 transition-colors" />
          </Link>
        </div>

        {/* Country pages */}
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="font-semibold text-gray-500">Available across Africa:</span>
          {GEO_PAGES.map((p) => (
            <Link key={p.slug} to={`/${p.slug}`} className="text-gray-600 hover:text-primary-700 transition-colors">
              {p.flag} {p.country}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

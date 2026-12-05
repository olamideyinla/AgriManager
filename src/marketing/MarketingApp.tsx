import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ScrollToTop } from '../shared/components/ScrollToTop'
import { CurrencyProvider } from '../features/landing/context/CurrencyContext'
import { RedirectIfAuthed } from './RedirectIfAuthed'
import { isMarketingPath } from './paths'
import { SEO_PAGES } from '../features/landing/config/seoPages'
import { GEO_PAGES } from '../features/landing/config/geoPages'
import { CALCULATORS } from '../features/calculators/config'
import { ARTICLES, nonEmptyCategories } from '../features/blog/content'

// Public marketing pages only — deliberately NO auth store, Dexie, sync, or
// React Query, so this bundle stays lean on the prerendered pages.
const LandingPage       = lazy(() => import('../features/landing/LandingPage'))
const PrivacyPage       = lazy(() => import('../features/landing/PrivacyPage'))
const TermsPage         = lazy(() => import('../features/landing/TermsPage'))
const ContactPage       = lazy(() => import('../features/landing/ContactPage'))
const FeaturesPage      = lazy(() => import('../features/landing/FeaturesPage'))
const SolutionPage      = lazy(() => import('../features/landing/SolutionPage'))
const AboutPage         = lazy(() => import('../features/landing/AboutPage'))
const PricingPage       = lazy(() => import('../features/landing/PricingPage'))
const DemoPage          = lazy(() => import('../features/landing/DemoPage'))
const SeoLandingPage    = lazy(() => import('../features/landing/SeoLandingPage'))
const GeoLandingPage    = lazy(() => import('../features/landing/GeoLandingPage'))
const CalculatorPage    = lazy(() => import('../features/calculators/CalculatorPage'))
const CalculatorsHubPage = lazy(() => import('../features/calculators/CalculatorsHubPage'))
const BlogHubPage       = lazy(() => import('../features/blog/BlogHubPage'))
const BlogCategoryPage  = lazy(() => import('../features/blog/CategoryPage'))
const ArticlePage       = lazy(() => import('../features/blog/ArticlePage'))
const LandingPartnersPage = lazy(() => import('../features/partners/LandingPartnersPage'))
const PartnerApplyPage  = lazy(() => import('../features/partners/PartnerApplyPage'))

function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-primary-50">
      <div className="text-center text-primary-700">
        <div className="text-4xl mb-2">🌾</div>
        <p className="text-sm opacity-80">Loading…</p>
      </div>
    </div>
  )
}

export default function MarketingApp() {
  return (
    <CurrencyProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<RedirectIfAuthed><LandingPage /></RedirectIfAuthed>} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/solutions/:slug" element={<SolutionPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/demo" element={<DemoPage />} />
            <Route path="/partners" element={<LandingPartnersPage />} />
            <Route path="/partners/apply" element={<PartnerApplyPage />} />

            {SEO_PAGES.map((p) => (
              <Route key={p.slug} path={`/${p.slug}`} element={<SeoLandingPage slug={p.slug} />} />
            ))}
            {GEO_PAGES.map((p) => (
              <Route key={p.slug} path={`/${p.slug}`} element={<GeoLandingPage slug={p.slug} />} />
            ))}

            <Route path="/farm-calculators" element={<CalculatorsHubPage />} />
            {CALCULATORS.map((c) => (
              <Route key={c.slug} path={`/${c.slug}`} element={<CalculatorPage slug={c.slug} />} />
            ))}

            <Route path="/blog" element={<BlogHubPage />} />
            {nonEmptyCategories().map((c) => (
              <Route key={c.slug} path={`/blog/category/${c.slug}`} element={<BlogCategoryPage slug={c.slug} />} />
            ))}
            {ARTICLES.map((a) => (
              <Route key={a.slug} path={`/blog/${a.slug}`} element={<ArticlePage slug={a.slug} />} />
            ))}

            {/* Anything the marketing bundle doesn't own → hand off to the app shell. */}
            <Route path="*" element={<HandoffToApp />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </CurrencyProvider>
  )
}

/**
 * Catch-all for paths the marketing bundle doesn't own.
 * - A real app/auth path reached via client-side navigation (e.g. a CTA calling
 *   navigate('/auth/signup')) → full-page load so the app bundle takes over.
 * - An unrecognised *marketing-pattern* path (e.g. a mistyped "/foo-software")
 *   → client-side redirect home, mirroring the app router's own fallback. This
 *   branch is essential: reloading such a path would just re-enter the marketing
 *   bundle and loop.
 */
function HandoffToApp() {
  const { pathname, search } = window.location
  const marketing = isMarketingPath(pathname)
  useEffect(() => {
    if (!marketing) window.location.replace(pathname + search)
  }, [marketing, pathname, search])
  return marketing ? <Navigate to="/" replace /> : null
}

import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ScrollToTop } from '../shared/components/ScrollToTop'
import { CurrencyProvider } from '../features/landing/context/CurrencyContext'
import { RedirectIfAuthed } from './RedirectIfAuthed'
import { isMarketingPath } from './paths'
import { SEO_PAGES } from '../features/landing/config/seoPages'
import { GEO_PAGES } from '../features/landing/config/geoPages'
import { CALCULATORS } from '../features/calculators/config'
import { ARTICLES, nonEmptyCategories } from '../features/blog/content'

// Pages are imported EAGERLY (not React.lazy). The marketing bundle is already
// small, and static imports are what make clean hydration possible: with lazy +
// Suspense the client would hydrate a loading spinner while the server sent the
// full page, which is a guaranteed hydration mismatch. Eager pages render the same
// tree the prerender produced, so hydrateRoot adopts the DOM instead of repainting
// it — collapsing the hero-H1 LCP toward FCP.
import HomePage from '../features/landing/home/HomePage'
import HowItWorksPage from '../features/landing/home/HowItWorksPage'
import PrivacyPage from '../features/landing/PrivacyPage'
import TermsPage from '../features/landing/TermsPage'
import ContactPage from '../features/landing/ContactPage'
import FeaturesPage from '../features/landing/FeaturesPage'
import SolutionPage from '../features/landing/SolutionPage'
import AboutPage from '../features/landing/AboutPage'
import PricingPage from '../features/landing/PricingPage'
import FaqPage from '../features/landing/FaqPage'
import SeoLandingPage from '../features/landing/SeoLandingPage'
import GeoLandingPage from '../features/landing/GeoLandingPage'
import CalculatorPage from '../features/calculators/CalculatorPage'
import CalculatorsHubPage from '../features/calculators/CalculatorsHubPage'
import BlogHubPage from '../features/blog/BlogHubPage'
import BlogCategoryPage from '../features/blog/CategoryPage'
import ArticlePage from '../features/blog/ArticlePage'
import LandingPartnersPage from '../features/partners/LandingPartnersPage'
import PartnerApplyPage from '../features/partners/PartnerApplyPage'
import WhyAgriManagerXPage from '../features/landing/WhyAgriManagerXPage'

export default function MarketingApp() {
  return (
    <CurrencyProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<RedirectIfAuthed><HomePage /></RedirectIfAuthed>} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/solutions/:slug" element={<SolutionPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/demo" element={<Navigate to="/contact" replace />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/partners" element={<LandingPartnersPage />} />
          <Route path="/partners/apply" element={<PartnerApplyPage />} />
          <Route path="/why-agrimanagerx" element={<WhyAgriManagerXPage />} />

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
      </BrowserRouter>
    </CurrencyProvider>
  )
}

/**
 * Catch-all for paths the marketing bundle doesn't own.
 * - A real app/auth path reached via client-side navigation (e.g. a CTA calling
 *   navigate('/auth/signup')) → full-page load so the app bundle takes over.
 * - An unrecognised *marketing-pattern* path (e.g. a mistyped "/foo-software")
 *   → client-side redirect home, mirroring the app router's own fallback.
 */
function HandoffToApp() {
  const { pathname, search } = window.location
  const marketing = isMarketingPath(pathname)
  useEffect(() => {
    if (!marketing) window.location.replace(pathname + search)
  }, [marketing, pathname, search])
  return marketing ? <Navigate to="/" replace /> : null
}

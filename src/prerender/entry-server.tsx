import type { ComponentType } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter, Routes, Route } from 'react-router-dom'
import HomePage from '../features/landing/home/HomePage'
import HowItWorksPage from '../features/landing/home/HowItWorksPage'
import PrivacyPage from '../features/landing/PrivacyPage'
import TermsPage from '../features/landing/TermsPage'
import ContactPage from '../features/landing/ContactPage'
import FeaturesPage from '../features/landing/FeaturesPage'
import WhyAgriManagerXPage from '../features/landing/WhyAgriManagerXPage'
import SolutionPage from '../features/landing/SolutionPage'
import AboutPage from '../features/landing/AboutPage'
import PricingPage from '../features/landing/PricingPage'
import FaqPage from '../features/landing/FaqPage'
import LandingPartnersPage from '../features/partners/LandingPartnersPage'
import PartnerApplyPage from '../features/partners/PartnerApplyPage'
import SeoLandingPage from '../features/landing/SeoLandingPage'
import { SEO_PAGES } from '../features/landing/config/seoPages'
import GeoLandingPage from '../features/landing/GeoLandingPage'
import { GEO_PAGES } from '../features/landing/config/geoPages'
import CalculatorPage from '../features/calculators/CalculatorPage'
import CalculatorsHubPage from '../features/calculators/CalculatorsHubPage'
import { CALCULATORS, CALCULATORS_HUB } from '../features/calculators/config'
import BlogHubPage from '../features/blog/BlogHubPage'
import BlogCategoryPage from '../features/blog/CategoryPage'
import ArticlePage from '../features/blog/ArticlePage'
import { ARTICLES, nonEmptyCategories } from '../features/blog/content'

/**
 * path → { route pattern, component }. The pattern matters for pages that read
 * useParams (e.g. /solutions/:slug) — rendering the component bare inside
 * StaticRouter would leave params empty.
 */
const PAGES: Record<string, { pattern: string; Component: ComponentType }> = {
  '/':                     { pattern: '/',                 Component: HomePage },
  '/privacy':              { pattern: '/privacy',          Component: PrivacyPage },
  '/terms':                { pattern: '/terms',            Component: TermsPage },
  '/contact':              { pattern: '/contact',          Component: ContactPage },
  '/features':             { pattern: '/features',         Component: FeaturesPage },
  '/why-agrimanagerx':     { pattern: '/why-agrimanagerx', Component: WhyAgriManagerXPage },
  '/how-it-works':         { pattern: '/how-it-works',     Component: HowItWorksPage },
  '/about':                { pattern: '/about',            Component: AboutPage },
  '/pricing':              { pattern: '/pricing',          Component: PricingPage },
  '/faq':                  { pattern: '/faq',              Component: FaqPage },
  '/partners':             { pattern: '/partners',         Component: LandingPartnersPage },
  '/partners/apply':       { pattern: '/partners/apply',   Component: PartnerApplyPage },
  '/solutions/livestock':  { pattern: '/solutions/:slug',  Component: SolutionPage },
  '/solutions/crops':      { pattern: '/solutions/:slug',  Component: SolutionPage },
  '/solutions/machinery':  { pattern: '/solutions/:slug',  Component: SolutionPage },
  // SEO vertical landing pages — slug bound so the static render resolves content.
  ...Object.fromEntries(
    SEO_PAGES.map((p) => [
      `/${p.slug}`,
      { pattern: `/${p.slug}`, Component: () => <SeoLandingPage slug={p.slug} /> },
    ]),
  ),
  // Country landing pages — slug bound likewise.
  ...Object.fromEntries(
    GEO_PAGES.map((p) => [
      `/${p.slug}`,
      { pattern: `/${p.slug}`, Component: () => <GeoLandingPage slug={p.slug} /> },
    ]),
  ),
  // Calculators hub + one page per tool.
  '/farm-calculators': { pattern: '/farm-calculators', Component: CalculatorsHubPage },
  ...Object.fromEntries(
    CALCULATORS.map((c) => [
      `/${c.slug}`,
      { pattern: `/${c.slug}`, Component: () => <CalculatorPage slug={c.slug} /> },
    ]),
  ),
  // Knowledge centre: hub, non-empty category pages, and articles.
  '/blog': { pattern: '/blog', Component: BlogHubPage },
  ...Object.fromEntries(
    nonEmptyCategories().map((c) => [
      `/blog/category/${c.slug}`,
      { pattern: `/blog/category/${c.slug}`, Component: () => <BlogCategoryPage slug={c.slug} /> },
    ]),
  ),
  ...Object.fromEntries(
    ARTICLES.map((a) => [
      `/blog/${a.slug}`,
      { pattern: `/blog/${a.slug}`, Component: () => <ArticlePage slug={a.slug} /> },
    ]),
  ),
}

/**
 * Prerender manifest for the SEO vertical pages, consumed by
 * scripts/prerender.mjs so each page is written to its own static HTML with
 * the correct title, description, and canonical. Derived from SEO_PAGES so
 * there is one source of truth.
 */
export const SEO_PRERENDER_ROUTES = SEO_PAGES.map((p) => ({
  path: `/${p.slug}`,
  out: `dist/${p.slug}/index.html`,
  title: p.metaTitle,
  description: p.metaDescription,
}))

/** Prerender manifest for the country landing pages. Same contract as above. */
export const GEO_PRERENDER_ROUTES = GEO_PAGES.map((p) => ({
  path: `/${p.slug}`,
  out: `dist/${p.slug}/index.html`,
  title: p.metaTitle,
  description: p.metaDescription,
}))

/** Prerender manifest for the calculators hub + each calculator. */
export const CALC_PRERENDER_ROUTES = [
  {
    path: `/${CALCULATORS_HUB.slug}`,
    out: `dist/${CALCULATORS_HUB.slug}/index.html`,
    title: CALCULATORS_HUB.metaTitle,
    description: CALCULATORS_HUB.metaDescription,
  },
  ...CALCULATORS.map((c) => ({
    path: `/${c.slug}`,
    out: `dist/${c.slug}/index.html`,
    title: c.metaTitle,
    description: c.metaDescription,
  })),
]

/**
 * Latest `dateUpdated` across a set of articles (ISO YYYY-MM-DD strings sort
 * chronologically). Used to give the blog hub and category pages a real
 * last-modified date that reflects their newest content, instead of the build
 * date — so sitemap <lastmod> stays trustworthy rather than churning each deploy.
 */
function latestUpdate(articles: typeof ARTICLES): string {
  return articles.reduce((max, a) => (a.dateUpdated > max ? a.dateUpdated : max), '1970-01-01')
}

/** Prerender manifest for the knowledge centre: hub + category pages + articles. */
export const BLOG_PRERENDER_ROUTES = [
  {
    path: '/blog',
    out: 'dist/blog/index.html',
    title: 'Farming Guides & Knowledge Centre | AgriManagerX',
    description:
      'Practical guides for poultry, fish, livestock, and crop farmers — feed, health, record keeping, profitability, and farm technology.',
    lastmod: latestUpdate(ARTICLES),
  },
  ...nonEmptyCategories().map((c) => ({
    path: `/blog/category/${c.slug}`,
    out: `dist/blog/category/${c.slug}/index.html`,
    title: `${c.name} Guides & Articles | AgriManagerX`,
    description: c.description,
    lastmod: latestUpdate(ARTICLES.filter((a) => a.category === c.slug)),
  })),
  ...ARTICLES.map((a) => ({
    path: `/blog/${a.slug}`,
    out: `dist/blog/${a.slug}/index.html`,
    title: a.metaTitle,
    description: a.metaDescription,
    lastmod: a.dateUpdated,
  })),
]

/**
 * Renders a public marketing route to an HTML string for splicing into the SPA
 * shell at build time, so crawlers see real content AND the client can hydrate it.
 *
 * Uses renderToString (not renderToStaticMarkup) so the markup carries the
 * structure React needs to hydrate (`hydrateRoot` in src/marketing/mount.tsx)
 * rather than discard and repaint it. The rendered DOM must match what
 * MarketingApp renders for this path on the client — hence eager (non-lazy)
 * pages and no Suspense boundary there. Effects still don't run here, so
 * geolocation/IntersectionObserver fall back to defaults, matching the client's
 * first render before those effects fire post-hydration.
 */
export function renderPage(path: string): string {
  const entry = PAGES[path]
  if (!entry) throw new Error(`No prerender mapping for path "${path}"`)
  const { pattern, Component } = entry

  return renderToString(
    <StaticRouter location={path}>
      <Routes>
        <Route path={pattern} element={<Component />} />
      </Routes>
    </StaticRouter>
  )
}

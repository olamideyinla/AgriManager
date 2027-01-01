/**
 * Decides whether a path belongs to the public marketing site (lean bundle) or
 * the authenticated app (full bundle). Used by the entry (main.tsx) to load the
 * right bundle at runtime.
 *
 * Safety: the APP bundle's router contains every route (including the marketing
 * ones), so misclassifying a marketing path as "app" only costs a heavier load —
 * the page still works. The only harmful mistake is sending an APP path to the
 * marketing bundle, so the rules below are specific and allow-listed; anything
 * unrecognised falls through to the app. Keep in sync with the marketing routes
 * (config/seoPages, geoPages, calculators, blog).
 */

const STATIC_MARKETING = new Set([
  '/',
  '/features',
  '/how-it-works',
  '/pricing',
  '/about',
  '/contact',
  '/demo',
  '/faq',
  '/partners',
  '/partners/apply',
  '/why-agrimanagerx',
  '/privacy',
  '/terms',
  '/farm-calculators',
])

export function isMarketingPath(pathname: string): boolean {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (STATIC_MARKETING.has(p)) return true
  if (p.startsWith('/blog')) return true // hub, categories, articles
  if (p.startsWith('/solutions/')) return true
  if (p.startsWith('/farm-management-software-')) return true // country pages
  if (p.endsWith('-software')) return true // vertical pages
  if (p.endsWith('-calculator')) return true // free calculators
  return false
}

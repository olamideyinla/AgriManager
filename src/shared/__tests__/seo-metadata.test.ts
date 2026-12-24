/**
 * SEO regression tests.
 *
 * These guard the technical-SEO invariants that are easy to break while editing
 * content: every indexable marketing page must have a unique, sane title and
 * meta description, exactly one meaningful H1, a URL-safe slug, and — crucially
 * — every internal link in the content configs must resolve to a real route
 * (this is what catches the "/sign-up should be /auth/signup" class of bug).
 *
 * The page set is read from the same single-source config files that drive the
 * router, the prerender manifest, and the sitemap, so these assertions apply to
 * exactly what ships.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { SEO_PAGES } from '../../features/landing/config/seoPages'
import { GEO_PAGES } from '../../features/landing/config/geoPages'
import { CALCULATORS, CALCULATORS_HUB } from '../../features/calculators/config'
import { ARTICLES, CATEGORIES, nonEmptyCategories } from '../../features/blog/content'
import { updateCanonicalUrl } from '../hooks/updateCanonicalUrl'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

// ── Build the full set of indexable marketing pages from the configs ──────────

type IndexablePage = {
  /** Route path, always leading-slash, never trailing-slash. */
  path: string
  title: string
  description: string
  /** The on-page H1 text (articles use their title as the H1). */
  h1: string
  faqCount: number
}

const STATIC_ROUTES: IndexablePage[] = [
  // These mirror scripts/prerender.mjs ROUTES; titles/descriptions are checked
  // for uniqueness alongside the config-driven pages.
  { path: '/', title: 'Free Farm Management Software for Poultry & Crops | AgriManagerX', description: 'Track eggs, feed, mortality, and profit from your phone — even offline. Manage poultry, fish, cattle, crops, inventory, payroll, and invoicing. Free to start.', h1: 'Farm Management Software', faqCount: 1 },
]

const pages: IndexablePage[] = [
  ...STATIC_ROUTES,
  ...SEO_PAGES.map((p) => ({ path: `/${p.slug}`, title: p.metaTitle, description: p.metaDescription, h1: p.h1, faqCount: p.faqs.length })),
  ...GEO_PAGES.map((p) => ({ path: `/${p.slug}`, title: p.metaTitle, description: p.metaDescription, h1: p.h1, faqCount: p.faqs.length })),
  ...CALCULATORS.map((c) => ({ path: `/${c.slug}`, title: c.metaTitle, description: c.metaDescription, h1: c.h1, faqCount: c.faqs.length })),
  ...ARTICLES.map((a) => ({ path: `/blog/${a.slug}`, title: a.metaTitle, description: a.metaDescription, h1: a.title, faqCount: 1 })),
]

// ── The set of every valid internal route, for link-integrity checks ──────────

const VALID_ROUTES = new Set<string>([
  '/', '/features', '/pricing', '/about', '/contact', '/demo',
  '/partners', '/partners/apply', '/privacy', '/terms',
  '/farm-calculators', '/blog',
  '/solutions/livestock', '/solutions/crops', '/solutions/machinery',
  ...SEO_PAGES.map((p) => `/${p.slug}`),
  ...GEO_PAGES.map((p) => `/${p.slug}`),
  ...CALCULATORS.map((c) => `/${c.slug}`),
  ...ARTICLES.map((a) => `/blog/${a.slug}`),
  ...CATEGORIES.map((c) => `/blog/category/${c.slug}`),
])

/** Public app routes the marketing content is allowed to deep-link into. */
const ALLOWED_APP_ROUTES = new Set<string>([
  '/auth/signup', '/auth/signin', '/auth/welcome', '/auth/forgot-password',
])

/** Every internal link target declared anywhere in the content configs. */
function collectInternalLinks(): { source: string; to: string }[] {
  const links: { source: string; to: string }[] = []
  SEO_PAGES.forEach((p) => p.related.forEach((r) => links.push({ source: `seo:${p.slug}`, to: r.to })))
  GEO_PAGES.forEach((p) => p.related.forEach((r) => links.push({ source: `geo:${p.slug}`, to: r.to })))
  CALCULATORS.forEach((c) => {
    c.related.forEach((r) => links.push({ source: `calc:${c.slug}`, to: r.to }))
    links.push({ source: `calc:${c.slug}:featureLink`, to: c.featureLink.to })
  })
  ARTICLES.forEach((a) => {
    a.related.forEach((r) => links.push({ source: `article:${a.slug}`, to: r.to }))
    a.body.forEach((b) => {
      if (b.type === 'callout' && b.cta) links.push({ source: `article:${a.slug}:cta`, to: b.cta.to })
    })
  })
  return links
}

/** Strip query/hash and any trailing slash, so comparisons are canonical. */
function normalizePath(to: string): string {
  const noHashQuery = to.split('#')[0].split('?')[0]
  return noHashQuery.replace(/\/+$/, '') || '/'
}

// ── Metadata: presence, uniqueness, length ────────────────────────────────────

describe('SEO metadata — every indexable page', () => {
  it('has a non-empty title and meta description', () => {
    for (const p of pages) {
      expect(p.title?.trim(), `title missing for ${p.path}`).toBeTruthy()
      expect(p.description?.trim(), `description missing for ${p.path}`).toBeTruthy()
    }
  })

  it('has a unique title across all pages', () => {
    const seen = new Map<string, string>()
    const dupes: string[] = []
    for (const p of pages) {
      const prev = seen.get(p.title)
      if (prev) dupes.push(`"${p.title}" on ${prev} and ${p.path}`)
      else seen.set(p.title, p.path)
    }
    expect(dupes, `duplicate titles:\n${dupes.join('\n')}`).toHaveLength(0)
  })

  it('has a unique meta description across all pages', () => {
    const seen = new Map<string, string>()
    const dupes: string[] = []
    for (const p of pages) {
      const prev = seen.get(p.description)
      if (prev) dupes.push(`${prev} and ${p.path}`)
      else seen.set(p.description, p.path)
    }
    expect(dupes, `duplicate descriptions:\n${dupes.join('\n')}`).toHaveLength(0)
  })

  it('keeps titles within a sensible length (15–90 chars)', () => {
    const bad = pages.filter((p) => p.title.length < 15 || p.title.length > 90)
      .map((p) => `${p.path} (${p.title.length})`)
    expect(bad, `titles out of bounds:\n${bad.join('\n')}`).toHaveLength(0)
  })

  it('keeps meta descriptions within a sensible length (50–200 chars)', () => {
    const bad = pages.filter((p) => p.description.length < 50 || p.description.length > 200)
      .map((p) => `${p.path} (${p.description.length})`)
    expect(bad, `descriptions out of bounds:\n${bad.join('\n')}`).toHaveLength(0)
  })

  it('has exactly one meaningful H1 string per page', () => {
    for (const p of pages) {
      expect(p.h1?.trim(), `H1 missing for ${p.path}`).toBeTruthy()
      expect(p.h1.length, `H1 too short for ${p.path}`).toBeGreaterThan(3)
    }
  })
})

// ── Slugs: URL-safe, unique, not colliding with app/auth space ────────────────

describe('SEO routes — slugs', () => {
  const slugs = [
    ...SEO_PAGES.map((p) => p.slug),
    ...GEO_PAGES.map((p) => p.slug),
    ...CALCULATORS.map((c) => c.slug),
    CALCULATORS_HUB.slug,
    ...ARTICLES.map((a) => a.slug),
    ...CATEGORIES.map((c) => c.slug),
  ]

  it('are lowercase, URL-safe and have no leading/trailing slash', () => {
    for (const s of slugs) {
      expect(s, `unsafe slug: ${s}`).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    }
  })

  it('has unique vertical/geo/calculator slugs (no route collisions)', () => {
    const topLevel = [
      ...SEO_PAGES.map((p) => p.slug),
      ...GEO_PAGES.map((p) => p.slug),
      ...CALCULATORS.map((c) => c.slug),
      CALCULATORS_HUB.slug,
    ]
    expect(new Set(topLevel).size).toBe(topLevel.length)
  })

  it('has unique article slugs', () => {
    const s = ARTICLES.map((a) => a.slug)
    expect(new Set(s).size).toBe(s.length)
  })

  it('does not collide with the reserved auth/app namespace', () => {
    const reserved = ['auth', 'dashboard', 'admin', 'settings', 'api']
    const topLevel = [...SEO_PAGES, ...GEO_PAGES, ...CALCULATORS].map((p) => p.slug)
    for (const s of topLevel) {
      expect(reserved).not.toContain(s.split('/')[0])
    }
  })
})

// ── Internal-link integrity ───────────────────────────────────────────────────

describe('Internal links in content configs', () => {
  it('every related / cta / featureLink target resolves to a real route', () => {
    const broken: string[] = []
    for (const { source, to } of collectInternalLinks()) {
      if (!to.startsWith('/')) continue // external or anchor — skip
      const path = normalizePath(to)
      if (!VALID_ROUTES.has(path) && !ALLOWED_APP_ROUTES.has(path)) {
        broken.push(`${source} -> ${to}`)
      }
    }
    expect(broken, `broken internal links:\n${broken.join('\n')}`).toHaveLength(0)
  })

  it('declares no trailing-slash internal links (canonical form)', () => {
    const slashed = collectInternalLinks()
      .filter(({ to }) => to.startsWith('/') && to.length > 1 && to.endsWith('/'))
      .map(({ source, to }) => `${source} -> ${to}`)
    expect(slashed, `trailing-slash links:\n${slashed.join('\n')}`).toHaveLength(0)
  })
})

// ── Structured-data prerequisites ─────────────────────────────────────────────

describe('FAQ content (FAQPage schema depends on it)', () => {
  it('every vertical, country and calculator page has at least one FAQ', () => {
    const empty = [
      ...SEO_PAGES.map((p) => ({ path: `/${p.slug}`, n: p.faqs.length })),
      ...GEO_PAGES.map((p) => ({ path: `/${p.slug}`, n: p.faqs.length })),
      ...CALCULATORS.map((c) => ({ path: `/${c.slug}`, n: c.faqs.length })),
    ].filter((x) => x.n === 0).map((x) => x.path)
    expect(empty, `pages missing FAQs:\n${empty.join('\n')}`).toHaveLength(0)
  })
})

describe('Blog article data', () => {
  it('references only categories that exist', () => {
    const known = new Set(CATEGORIES.map((c) => c.slug))
    const bad = ARTICLES.filter((a) => !known.has(a.category)).map((a) => a.slug)
    expect(bad, `articles with unknown category:\n${bad.join('\n')}`).toHaveLength(0)
  })

  it('has valid ISO publish/updated dates with updated >= published', () => {
    const iso = /^\d{4}-\d{2}-\d{2}$/
    for (const a of ARTICLES) {
      expect(a.datePublished, `${a.slug} datePublished`).toMatch(iso)
      expect(a.dateUpdated, `${a.slug} dateUpdated`).toMatch(iso)
      expect(
        new Date(a.dateUpdated).getTime() >= new Date(a.datePublished).getTime(),
        `${a.slug}: dateUpdated before datePublished`,
      ).toBe(true)
    }
  })

  it('nonEmptyCategories only returns categories that actually have articles', () => {
    const counts = new Map<string, number>()
    ARTICLES.forEach((a) => counts.set(a.category, (counts.get(a.category) ?? 0) + 1))
    for (const c of nonEmptyCategories()) {
      expect((counts.get(c.slug) ?? 0), `category ${c.slug} is empty`).toBeGreaterThan(0)
    }
  })
})

// ── Canonical URL normalization (trailing-slash safety) ───────────────────────

describe('updateCanonicalUrl', () => {
  beforeEach(() => {
    document.head.innerHTML =
      '<link rel="canonical" href="https://www.agrimanagerx.com/" />' +
      '<meta property="og:url" content="https://www.agrimanagerx.com/" />'
  })

  const setPath = (p: string) => window.history.replaceState({}, '', p)
  const canonical = () => document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href
  const ogUrl = () => document.querySelector('meta[property="og:url"]')!.getAttribute('content')

  it('strips a trailing slash so it matches the prerendered canonical', () => {
    setPath('/features/')
    updateCanonicalUrl()
    expect(canonical()).toBe(`${SITE_ORIGIN}/features`)
    expect(ogUrl()).toBe(`${SITE_ORIGIN}/features`)
  })

  it('keeps the site root as "/"', () => {
    setPath('/')
    updateCanonicalUrl()
    expect(canonical()).toBe(`${SITE_ORIGIN}/`)
  })

  it('ignores query strings and hashes', () => {
    setPath('/pricing?ref=x#plans')
    updateCanonicalUrl()
    expect(canonical()).toBe(`${SITE_ORIGIN}/pricing`)
  })

  it('restores the previous canonical on cleanup', () => {
    setPath('/about')
    const restore = updateCanonicalUrl()
    expect(canonical()).toBe(`${SITE_ORIGIN}/about`)
    restore()
    expect(canonical()).toBe(`${SITE_ORIGIN}/`)
  })
})

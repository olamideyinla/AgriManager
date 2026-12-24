/**
 * SEO routing regression tests — real 404s and SPA-fallback integrity.
 *
 * The SPA fallback in vercel.json is deliberately NOT a catch-all: it rewrites
 * only the authenticated app's own route prefixes to /app.html. Marketing pages
 * are prerendered static files (served from the filesystem first), and anything
 * that is neither a static file nor an app route must fall through to
 * dist/404.html with a real 404 status — not the old soft-404 (HTTP 200 via
 * app.html) that every unknown URL used to return.
 *
 * The risk of a scoped fallback is that a *real* app route with no matching
 * rewrite would 404 on a hard refresh / deep link. These tests remove that risk
 * by asserting every literal app route in the router is covered by a rewrite,
 * and that representative unknown URLs are not (so they 404).
 */
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { isMarketingPath } from '../../marketing/paths'

const root = process.cwd()
const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf-8'))
const routerSrc = readFileSync(resolve(root, 'src/routes/index.tsx'), 'utf-8')

/** Rewrite source prefixes with the `/:path*` (or similar) suffix stripped. */
const rewritePrefixes: string[] = (vercel.rewrites ?? []).map((r: { source: string }) =>
  r.source.replace(/\/:[^/]+\*?$/, '').replace(/\/\(\.\*\)$/, '') || '/',
)

/** A path is reachable via the SPA fallback if it equals or sits under a prefix. */
const coveredByRewrite = (p: string) =>
  rewritePrefixes.some((prefix) => p === prefix || p.startsWith(prefix + '/'))

/** Every literal (non-parameterised) route path declared in the app router. */
const literalRoutes = Array.from(routerSrc.matchAll(/path="(\/[^"]*)"/g))
  .map((m) => m[1])
  .filter((p) => !p.includes(':') && !p.includes('*'))

describe('vercel.json SPA fallback', () => {
  it('is scoped — it has no catch-all rewrite (which would reintroduce soft-404s)', () => {
    const catchAll = rewritePrefixes.filter((p) => p === '/' || p === '')
    expect(catchAll, 'a root-level rewrite would make every unknown URL return 200').toHaveLength(0)
  })

  it('covers every app (non-marketing) route in the router, so none 404 on hard refresh', () => {
    const appRoutes = literalRoutes.filter((p) => !isMarketingPath(p))
    const uncovered = appRoutes.filter((p) => !coveredByRewrite(p))
    expect(
      uncovered,
      `these app routes have no vercel.json rewrite and would 404 on direct load:\n${uncovered.join('\n')}`,
    ).toHaveLength(0)
  })

  it('does not rewrite unknown marketing-pattern URLs (they must fall through to 404)', () => {
    const unknown = ['/nonexistent-software', '/totally-random-page', '/foo-calculator', '/blog-typo']
    const wronglyCovered = unknown.filter((p) => coveredByRewrite(p))
    expect(
      wronglyCovered,
      `these unknown URLs are rewritten to the app shell (soft 404) instead of returning 404:\n${wronglyCovered.join('\n')}`,
    ).toHaveLength(0)
  })

  it('all rewrite destinations point at the app shell', () => {
    for (const r of vercel.rewrites ?? []) {
      expect(r.destination).toBe('/app.html')
    }
  })
})

describe('Open Graph images', () => {
  const prerenderSrc = readFileSync(resolve(root, 'scripts/prerender.mjs'), 'utf-8')
  // Every og:image path the prerender can emit, extracted from its mapping.
  const referenced = Array.from(new Set(
    Array.from(prerenderSrc.matchAll(/['"](\/og[a-z-]*\.png)['"]/g)).map((m) => m[1]),
  ))

  it('references more than one share image (per-template, not one generic image)', () => {
    expect(referenced.length).toBeGreaterThan(1)
  })

  it('every referenced share image is committed in public/', () => {
    const missing = referenced.filter((p) => !existsSync(resolve(root, 'public', p.replace(/^\//, ''))))
    expect(missing, `og:image files referenced by prerender but not committed:\n${missing.join('\n')}`).toHaveLength(0)
  })
})

describe('404 page', () => {
  it('ships a static 404.html that Vercel serves with a real 404 status', () => {
    expect(existsSync(resolve(root, 'public/404.html')), 'public/404.html is missing').toBe(true)
  })

  it('the 404 page is noindex and links back into the crawlable site', () => {
    const html = readFileSync(resolve(root, 'public/404.html'), 'utf-8')
    expect(html).toMatch(/name="robots"[^>]*noindex/)
    expect(html).toMatch(/href="\/"/) // link home
    expect(html).toMatch(/href="\/features"/)
  })
})

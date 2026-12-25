/**
 * GEO/AEO structured-data & crawler-policy regression tests.
 *
 * Guards the sitewide entity graph in index.html (Organization / WebSite /
 * SoftwareApplication), the entity @id links between them, and two integrity
 * rules from the brief: no fabricated ratings in schema, and AI crawlers must
 * not be accidentally blocked.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isMarketingPath } from '../../marketing/paths'

const root = process.cwd()
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf-8')
const robots = readFileSync(resolve(root, 'public/robots.txt'), 'utf-8')
const prerenderSrc = readFileSync(resolve(root, 'scripts/prerender.mjs'), 'utf-8')

/** Parse every JSON-LD block from a document. */
function jsonLdBlocks(html: string): Record<string, unknown>[] {
  return Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)).map(
    (m) => JSON.parse(m[1]),
  )
}

const blocks = jsonLdBlocks(indexHtml)
const byType = (t: string) => blocks.find((b) => b['@type'] === t)
const ORG_ID = 'https://www.agrimanagerx.com/#organization'

describe('index.html JSON-LD', () => {
  it('every structured-data block is valid JSON', () => {
    // jsonLdBlocks throws on parse error, so reaching here means all parsed.
    expect(blocks.length).toBeGreaterThanOrEqual(3)
  })

  it('declares Organization, WebSite and SoftwareApplication entities', () => {
    expect(byType('Organization'), 'Organization missing').toBeTruthy()
    expect(byType('WebSite'), 'WebSite missing').toBeTruthy()
    expect(byType('SoftwareApplication'), 'SoftwareApplication missing').toBeTruthy()
  })

  it('Organization has a stable @id and a non-empty sameAs', () => {
    const org = byType('Organization')!
    expect(org['@id']).toBe(ORG_ID)
    expect(Array.isArray(org.sameAs) && (org.sameAs as unknown[]).length > 0).toBe(true)
  })

  it('WebSite and SoftwareApplication link to the Organization by @id (entity graph)', () => {
    const site = byType('WebSite')! as { publisher?: { '@id'?: string } }
    const app = byType('SoftwareApplication')! as {
      publisher?: { '@id'?: string }
      author?: { '@id'?: string }
    }
    expect(site.publisher?.['@id']).toBe(ORG_ID)
    expect(app.publisher?.['@id']).toBe(ORG_ID)
    expect(app.author?.['@id']).toBe(ORG_ID)
  })

  it('SoftwareApplication states a factual featureList and real offers', () => {
    const app = byType('SoftwareApplication')! as { featureList?: unknown[]; offers?: unknown[] }
    expect(Array.isArray(app.featureList) && app.featureList.length > 0).toBe(true)
    expect(Array.isArray(app.offers) && app.offers!.length === 3).toBe(true)
  })

  it('does NOT contain fabricated ratings in schema (no aggregateRating/review)', () => {
    // The "4.6/5" hero badge has no verifiable source — it must not be encoded as
    // schema, which would be misleading structured data.
    expect(indexHtml).not.toMatch(/aggregateRating|"ratingValue"|"reviewCount"|"@type"\s*:\s*"Review"/)
  })
})

describe('robots.txt crawler policy', () => {
  it('does not blanket-block all crawlers', () => {
    expect(robots).not.toMatch(/^\s*Disallow:\s*\/\s*$/m)
  })

  it('does not give AI crawlers their own blocking groups', () => {
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'OAI-SearchBot', 'CCBot']) {
      // A "User-agent: <bot>" line would create an override group; we intentionally
      // govern them all through the shared "User-agent: *" group instead.
      expect(robots, `${bot} should not have its own group`).not.toMatch(new RegExp(`User-agent:\\s*${bot}`, 'i'))
    }
  })

  it('references the sitemap', () => {
    expect(robots).toMatch(/Sitemap:\s*https:\/\/www\.agrimanagerx\.com\/sitemap\.xml/)
  })
})

describe('/faq resource', () => {
  it('is classified as a static marketing page (served, not rewritten to 404)', () => {
    expect(isMarketingPath('/faq')).toBe(true)
  })

  it('is registered in the prerender manifest', () => {
    expect(prerenderSrc).toMatch(/path:\s*'\/faq'/)
  })
})

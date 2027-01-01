/**
 * Post-build step that fixes the "every route serves the homepage" problem.
 *
 * Two jobs:
 *
 * 1. Renders EVERY public marketing page to its own static dist/<route>/index.html
 *    with correct title, description, canonical, and og:url. Vercel serves files
 *    from the filesystem before applying rewrites, so /features gets
 *    dist/features/index.html — not the SPA fallback. Crawlers and first paint
 *    see the right content per route.
 *
 * 2. Writes dist/app.html — a pristine copy of the SPA shell with NO prerendered
 *    markup — which vercel.json rewrites all remaining (app/auth) routes to.
 *    Without this, the rewrite fallback was dist/index.html, which contains the
 *    fully prerendered HOMEPAGE, so /dashboard, /features (pre-fix), and every
 *    other route served homepage content, title, and canonical at the HTTP level.
 *
 * Deliberately NOT using vite-plugin-prerender/Puppeteer: this project builds
 * with rolldown-vite (vite@8), and a Puppeteer-based prerenderer adds a ~300MB
 * Chromium download plus real flakiness risk to the Vercel build. This script
 * reuses Vite's own supported SSR build path instead.
 *
 * app.html is written before the SSR build so that even if prerendering fails,
 * the SPA rewrite target exists and the site still works; page prerender
 * failures are logged and swallowed.
 */
import { build } from 'vite'
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'fs'
import { pathToFileURL } from 'url'
import path from 'path'

const root = process.cwd()
const mode = process.env.PRERENDER_MODE || 'production'

const SITE_ORIGIN = 'https://www.agrimanagerx.com'

// Per-template Open Graph / Twitter share images (generated and committed by
// scripts/generate-og-image.mjs). Keep these filenames in sync with that script.
// Returns the image path for a route so social/AI previews are relevant to the
// page type instead of one generic image for the whole site.
function ogImagePathFor(p) {
  if (p.startsWith('/farm-management-software-')) return '/og-countries.png' // country pages
  if (p.endsWith('-software')) return '/og-software.png' // vertical product pages
  if (p.endsWith('-calculator') || p === '/farm-calculators') return '/og-calculators.png'
  if (p === '/blog' || p.startsWith('/blog/')) return '/og-guides.png' // knowledge centre
  return '/og-image.png' // core pages (home, features, pricing, about, …)
}

// Titles/descriptions must mirror what each page sets client-side via
// usePageMeta/usePageTitle, so there's no flicker or crawler/browser mismatch.
const ROUTES = [
  {
    path: '/',
    out: 'dist/index.html',
    title: 'Free Farm Management Software for Poultry & Crops | AgriManagerX',
    description:
      'Track eggs, feed, mortality, and profit from your phone — even offline. Manage poultry, fish, cattle, crops, inventory, payroll, and invoicing. Free to start.',
  },
  {
    path: '/features',
    out: 'dist/features/index.html',
    title: 'Features — AgriManagerX',
    description:
      'Six farm management modules in one platform: livestock, crops, machinery, inventory, reporting, and an offline-first mobile app.',
  },
  {
    path: '/how-it-works',
    out: 'dist/how-it-works/index.html',
    title: 'How AgriManagerX Works | Farm Management, Teams, Health & Reports',
    description:
      'See how AgriManagerX works end to end: farm setup, team roles and permissions, daily logging, health records, reports and alerts, finances, and offline sync.',
  },
  {
    path: '/about',
    out: 'dist/about/index.html',
    title: 'About Us — AgriManagerX',
    description:
      'Why AgriManagerX exists: giving every growing farm the operational power of a large enterprise, in a tool every farmhand can use.',
  },
  {
    path: '/pricing',
    out: 'dist/pricing/index.html',
    title: 'Pricing — AgriManagerX',
    description:
      'Simple, transparent farm software pricing in your local currency. Start free, upgrade when you are ready.',
  },
  {
    path: '/demo',
    out: 'dist/demo/index.html',
    title: 'Book a Demo — AgriManagerX',
    description:
      'A 30-minute live walkthrough of AgriManagerX set up for a farm like yours. No sales script, no obligation.',
  },
  {
    path: '/contact',
    out: 'dist/contact/index.html',
    title: 'Contact Us — AgriManagerX',
    description: 'Questions or feedback about AgriManagerX? Get in touch — we respond within one business day.',
  },
  {
    path: '/faq',
    out: 'dist/faq/index.html',
    title: 'Frequently Asked Questions | AgriManagerX',
    description:
      'Answers to common questions about AgriManagerX farm management software — supported farming types, offline use, pricing, data ownership, teams, and getting started.',
  },
  {
    path: '/why-agrimanagerx',
    out: 'dist/why-agrimanagerx/index.html',
    title: 'Why AgriManagerX',
    description:
      'See why farmers are switching from notebooks and spreadsheets to AgriManagerX — free to start, works offline, built for real farms.',
  },
  {
    path: '/partners',
    out: 'dist/partners/index.html',
    title: 'Become a Partner — AgriManagerX',
    description:
      'Earn commission referring farmers to AgriManagerX. Apply to the partner programme — no tech background required.',
  },
  {
    path: '/partners/apply',
    out: 'dist/partners/apply/index.html',
    title: 'Apply to Partner — AgriManagerX',
    description: 'Apply to the AgriManagerX Partner programme in a few minutes.',
  },
  {
    path: '/solutions/livestock',
    out: 'dist/solutions/livestock/index.html',
    title: 'Livestock Operations — AgriManagerX',
    description:
      'A live picture of every animal and every flock — health, feed, growth, and losses — wherever you are.',
  },
  {
    path: '/solutions/crops',
    out: 'dist/solutions/crops/index.html',
    title: 'Crop & Field Management — AgriManagerX',
    description:
      'Every activity, every input, and every harvest logged per field — so you see performance building through the season.',
  },
  {
    path: '/solutions/machinery',
    out: 'dist/solutions/machinery/index.html',
    title: 'Farm Machinery & Assets — AgriManagerX',
    description:
      'Every machine on the books — service schedules, fuel logs, repair history, and true running cost.',
  },
  {
    path: '/privacy',
    out: 'dist/privacy/index.html',
    title: 'Privacy Policy — AgriManagerX',
    description: 'How AgriManagerX collects, uses, stores, and protects your farm and account data.',
  },
  {
    path: '/terms',
    out: 'dist/terms/index.html',
    title: 'Terms of Service — AgriManagerX',
    description: 'The terms governing your use of the AgriManagerX farm management application.',
  },
]

function renderRouteHtml(shell, route, markup) {
  let page = shell.replace('<div id="root"></div>', `<div id="root">${markup}</div>`)
  page = page.replace(/<title>.*?<\/title>/s, `<title>${route.title}</title>`)
  page = page.replace(
    /(<meta name="description" content=")[^"]*(")/,
    `$1${route.description}$2`
  )
  page = page.replace(
    /(<meta property="og:title" content=")[^"]*(")/,
    `$1${route.title}$2`
  )
  page = page.replace(
    /(<meta property="og:description" content=")[^"]*(")/,
    `$1${route.description}$2`
  )
  const canonicalUrl = `${SITE_ORIGIN}${route.path}`
  page = page.replace(
    /(<link rel="canonical" href=")[^"]*(")/,
    `$1${canonicalUrl}$2`
  )
  page = page.replace(
    /(<meta property="og:url" content=")[^"]*(")/,
    `$1${canonicalUrl}$2`
  )
  const ogImage = `${SITE_ORIGIN}${ogImagePathFor(route.path)}`
  page = page.replace(
    /(<meta property="og:image" content=")[^"]*(")/,
    `$1${ogImage}$2`
  )
  page = page.replace(
    /(<meta name="twitter:image" content=")[^"]*(")/,
    `$1${ogImage}$2`
  )
  return page
}

async function main() {
  const shellPath = path.resolve(root, 'dist/index.html')
  const shell = readFileSync(shellPath, 'utf-8')

  // dist/app.html is now produced by Vite from its own HTML entry (app.html →
  // src/app/mount.tsx), so it already references the APP bundle. Do NOT overwrite
  // it with the marketing shell — vercel.json rewrites unmatched (app/auth)
  // routes to /app.html, and those must boot the app bundle, not marketing.
  if (!existsSync(path.resolve(root, 'dist/app.html'))) {
    writeFileSync(path.resolve(root, 'dist/app.html'), shell)
    console.warn('[prerender] dist/app.html was missing — wrote marketing shell as a fallback')
  }

  await build({
    configFile: path.resolve(root, 'vite.ssr.config.ts'),
    mode,
    logLevel: 'warn',
  })

  const entryUrl = pathToFileURL(path.resolve(root, 'dist-ssr/entry-server.mjs')).href
  const {
    renderPage,
    SEO_PRERENDER_ROUTES,
    GEO_PRERENDER_ROUTES,
    CALC_PRERENDER_ROUTES,
    BLOG_PRERENDER_ROUTES,
  } = await import(entryUrl)

  // SEO vertical + country + calculator + knowledge-centre pages are defined in
  // config/*.ts and surfaced here via entry-server, so adding a page there
  // prerenders it with no edits to this script.
  const allRoutes = [
    ...ROUTES,
    ...(SEO_PRERENDER_ROUTES ?? []),
    ...(GEO_PRERENDER_ROUTES ?? []),
    ...(CALC_PRERENDER_ROUTES ?? []),
    ...(BLOG_PRERENDER_ROUTES ?? []),
  ]

  const prerendered = []
  for (const route of allRoutes) {
    try {
      const markup = renderPage(route.path)
      const page = renderRouteHtml(shell, route, markup)
      const outPath = path.resolve(root, route.out)
      mkdirSync(path.dirname(outPath), { recursive: true })
      writeFileSync(outPath, page)
      prerendered.push(route.path)
      console.log(`[prerender] ${route.path} → ${route.out} (${(markup.length / 1024).toFixed(1)} KB of markup)`)
    } catch (err) {
      console.warn(`[prerender] FAILED ${route.path} — route will fall back to the clean SPA shell`)
      console.warn(err)
    }
  }

  const prerenderedSet = new Set(prerendered)
  const prerenderedRoutes = allRoutes.filter((r) => prerenderedSet.has(r.path))

  writeSitemap(prerenderedRoutes)
  writeLlmsTxt(prerenderedRoutes)

  rmSync(path.resolve(root, 'dist-ssr'), { recursive: true, force: true })
}

/**
 * Generates dist/llms.txt — a curated map of the public site for AI search
 * systems (ChatGPT, Perplexity, Gemini). Built from the same route manifest as
 * the sitemap so it never drifts. Not a ranking guarantee; a discoverability aid.
 */
function writeLlmsTxt(routes) {
  const cleanTitle = (t) => t.replace(/\s*[|—]\s*AgriManagerX.*$/, '').trim()
  const line = (r) => {
    const label = cleanTitle(r.title)
    const desc = r.description ? `: ${r.description}` : ''
    return `- [${label}](${SITE_ORIGIN}${r.path})${desc}`
  }
  const has = (pred) => routes.filter(pred)

  const core = has((r) => ['/', '/features', '/pricing', '/demo', '/about', '/contact', '/faq'].includes(r.path))
  const byType = has((r) => r.path.endsWith('-software') && !r.path.startsWith('/farm-management-software-'))
  const byCountry = has((r) => r.path.startsWith('/farm-management-software-'))
  const calculators = has((r) => r.path.endsWith('-calculator') || r.path === '/farm-calculators')
  const guides = has((r) => r.path.startsWith('/blog') && !r.path.startsWith('/blog/category/'))

  const section = (heading, items) =>
    items.length ? `## ${heading}\n\n${items.map(line).join('\n')}\n` : ''

  const body = `# AgriManagerX

> Offline-first farm management software for poultry, livestock, fish, and crop farms — built for small and mid-size operations across Africa, Asia, and Latin America.

AgriManagerX helps farmers run production, finances, inventory, payroll, and invoicing from a single mobile-first app that works without internet and syncs when back online. It supports layers, broilers, cattle (dairy and beef), pigs, fish, crops, and other enterprises, turning daily records into live feed conversion, cost per unit, and profit per enterprise. There is a free plan (up to 3 enterprises, full daily tracking, financial dashboard, offline) and paid Pro and X plans billed in local currency.

${section('Core pages', core)}
${section('Farm management software by type', byType)}
${section('Farm management software by country', byCountry)}
${section('Free calculators (no sign-up)', calculators)}
${section('Guides & knowledge centre', guides)}
## More

- [All guides](${SITE_ORIGIN}/blog)
- [Privacy policy](${SITE_ORIGIN}/privacy)
- [Terms of service](${SITE_ORIGIN}/terms)
`

  writeFileSync(path.resolve(root, 'dist/llms.txt'), body)
  console.log('[prerender] llms.txt written')
}

/**
 * Regenerates dist/sitemap.xml from exactly the routes that were prerendered.
 * Replaces the hand-maintained public/sitemap.xml so the sitemap can never
 * drift from the real page set.
 *
 * Each URL carries a real <lastmod>: blog routes bring their own (article
 * dateUpdated; hub/category pages use their newest article) via
 * BLOG_PRERENDER_ROUTES, and evergreen marketing pages fall back to a single
 * stable date. Only the auth entry points are excluded — they are served by
 * app.html (noindex,nofollow), so advertising them as indexable would
 * contradict that signal; they remain crawlable via robots.txt.
 *
 * @param {{ path: string, lastmod?: string }[]} routes
 */
function writeSitemap(routes) {
  // Stable last-modified for evergreen marketing pages (home, features,
  // verticals, country, calculators, legal). Kept deliberately constant — bump
  // only when that evergreen copy is meaningfully revised — so <lastmod> stays
  // a trustworthy signal instead of churning on every deploy (the old behaviour
  // stamped today's build date on every URL).
  const EVERGREEN_LASTMOD = '2026-12-24'

  const priorityFor = (p) => {
    if (p === '/') return '1.0'
    if (p === '/pricing') return '0.9'
    if (p.startsWith('/farm-management-software-')) return '0.8' // country pages
    if (p.endsWith('-software')) return '0.8' // SEO vertical pages
    if (p.endsWith('-calculator') || p === '/farm-calculators') return '0.7' // free tools
    if (p === '/blog' || p.startsWith('/blog/category/')) return '0.6' // knowledge-centre hubs
    if (p.startsWith('/blog/')) return '0.7' // articles
    if (p === '/features' || p === '/demo') return '0.8'
    if (p.startsWith('/solutions/')) return '0.7'
    if (p.startsWith('/auth/')) return '0.4'
    if (p === '/privacy' || p === '/terms') return '0.3'
    return '0.6'
  }
  const changefreqFor = (p) => {
    if (p === '/' || p === '/pricing') return 'weekly'
    if (p === '/privacy' || p === '/terms' || p.startsWith('/auth/')) return 'yearly'
    return 'monthly'
  }

  const urls = routes
    .map(({ path: p, lastmod }) => {
      const mod = lastmod || EVERGREEN_LASTMOD
      return `  <url>\n    <loc>${SITE_ORIGIN}${p}</loc>\n    <lastmod>${mod}</lastmod>\n    <changefreq>${changefreqFor(p)}</changefreq>\n    <priority>${priorityFor(p)}</priority>\n  </url>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  writeFileSync(path.resolve(root, 'dist/sitemap.xml'), xml)
  console.log(`[prerender] sitemap.xml → ${routes.length} URLs`)
}

main().catch((err) => {
  console.warn('[prerender] Skipped — SSR prerender failed, shipping the client-only SPA shell instead.')
  console.warn(err)
})

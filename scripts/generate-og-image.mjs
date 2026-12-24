/**
 * Generates the Open Graph / Twitter Card share images into public/.
 *
 * Run once locally and commit the resulting PNGs — this is NOT part of the build
 * pipeline. Regenerating on every Vercel build would depend on fonts being present
 * on the build image, which isn't guaranteed; committed static assets remove that
 * risk entirely and match what social crawlers expect (stable, cacheable files at
 * fixed URLs).
 *
 * Produces:
 *   og-image.png        default / core pages (home, features, pricing, …)
 *   og-software.png     vertical "*-software" product pages
 *   og-countries.png    country "farm-management-software-<country>" pages
 *   og-calculators.png  the calculators hub + each calculator
 *   og-guides.png       the knowledge centre (blog hub, categories, articles)
 *
 * scripts/prerender.mjs selects the right one per route via its own
 * og:image mapping — keep the two in sync.
 *
 * Usage: node scripts/generate-og-image.mjs
 */
import sharp from 'sharp'
import { writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.resolve(__dirname, '../public')

const WIDTH = 1200
const HEIGHT = 630

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Shared chrome: gradient background, gold top rule, product mini-dashboard, footer. */
function chrome() {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2D6A4F" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#1B4332" stop-opacity="1"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#1B4332"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  <rect x="0" y="0" width="${WIDTH}" height="6" fill="#DAA520"/>

  <!-- Phone mockup -->
  <rect x="880" y="100" width="240" height="430" rx="24" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>
  <rect x="892" y="130" width="216" height="380" rx="12" fill="rgba(255,255,255,0.08)"/>
  <rect x="905" y="150" width="190" height="50" rx="8" fill="#22C55E"/>
  <text x="920" y="182" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="16" fill="#FFFFFF">87.2% Production</text>
  <rect x="905" y="215" width="190" height="50" rx="8" fill="#DAA520"/>
  <text x="920" y="247" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="16" fill="#1B4332">Revenue up 18%</text>
  <rect x="905" y="280" width="190" height="80" rx="8" fill="rgba(255,255,255,0.15)"/>
  ${[35, 50, 40, 60, 55, 70, 65].map((h, i) => `<rect x="${915 + i * 25}" y="${340 - h}" width="18" height="${h}" fill="rgba(45,106,79,0.9)"/>`).join('')}

  <rect x="0" y="${HEIGHT - 60}" width="${WIDTH}" height="60" fill="rgba(255,255,255,0.12)"/>
  <text x="${WIDTH / 2}" y="${HEIGHT - 22}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="rgba(255,255,255,0.75)">agrimanagerx.com</text>`
}

/** The original default share image: AgriManagerX wordmark as the hero. */
function defaultSvg() {
  const FEATURES = [
    'Track production, feed & mortality',
    'See profit per flock, pond, or harvest',
    'Works offline — syncs when connected',
    'Free to start. No credit card required.',
  ]
  return `
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  ${chrome()}
  <text x="80" y="170" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="72" fill="#FFFFFF">AgriManagerX</text>
  <text x="80" y="222" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="32" fill="#DAA520">Farm smarter, grow faster.</text>
  ${FEATURES.map((line, i) => `
  <text x="80" y="${320 + i * 52}" font-family="Helvetica, Arial, sans-serif" font-size="27" fill="rgba(255,255,255,0.92)">${esc(line)}</text>
  `).join('')}
</svg>`
}

/** Greedy word-wrap into at most two lines of roughly `maxChars` characters. */
function wrap(title, maxChars = 18) {
  const words = title.split(' ')
  const lines = ['']
  for (const w of words) {
    const candidate = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w
    if (candidate.length > maxChars && lines[lines.length - 1]) lines.push(w)
    else lines[lines.length - 1] = candidate
  }
  return lines.slice(0, 2)
}

/** A category share image: small wordmark eyebrow, big wrapped title, 3 bullets. */
function categorySvg({ eyebrow, title, bullets }) {
  const titleLines = wrap(title)
  return `
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  ${chrome()}
  <text x="80" y="118" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="34" fill="#DAA520">${esc(eyebrow)}</text>
  ${titleLines
    .map((line, i) => `<text x="80" y="${196 + i * 66}" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="58" fill="#FFFFFF">${esc(line)}</text>`)
    .join('\n  ')}
  ${bullets
    .map((line, i) => `<text x="80" y="${titleLines.length * 66 + 240 + i * 50}" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="rgba(255,255,255,0.92)">${esc(line)}</text>`)
    .join('\n  ')}
</svg>`
}

const VARIANTS = [
  { file: 'og-image.png', svg: defaultSvg() },
  {
    file: 'og-software.png',
    svg: categorySvg({
      eyebrow: 'AgriManagerX',
      title: 'Farm Management Software',
      bullets: [
        'For poultry, layers, broilers, fish, pigs & crops',
        'Production, feed, mortality & profit in one place',
        'Offline-first — works without internet',
      ],
    }),
  },
  {
    file: 'og-countries.png',
    svg: categorySvg({
      eyebrow: 'AgriManagerX',
      title: 'Built for Farms in Africa',
      bullets: [
        'Track feed, mortality & profit in your currency',
        'Keeps working through power cuts & weak network',
        'Free to start — no credit card required',
      ],
    }),
  },
  {
    file: 'og-calculators.png',
    svg: categorySvg({
      eyebrow: 'AgriManagerX · Free Tools',
      title: 'Free Farm Calculators',
      bullets: [
        'FCR, egg cost, mortality & profitability',
        'Instant results — no sign-up required',
        'For poultry, fish, livestock & crops',
      ],
    }),
  },
  {
    file: 'og-guides.png',
    svg: categorySvg({
      eyebrow: 'AgriManagerX · Knowledge Centre',
      title: 'Farming Guides & Know-How',
      bullets: [
        'Practical guides for poultry, fish & livestock',
        'Feed, health, records & profitability',
        'Written for small & mid-size farms',
      ],
    }),
  },
]

for (const { file, svg } of VARIANTS) {
  const buffer = await sharp(Buffer.from(svg)).png().toBuffer()
  writeFileSync(path.join(publicDir, file), buffer)
  console.log(`Generated public/${file} (${(buffer.length / 1024).toFixed(1)} KB)`)
}

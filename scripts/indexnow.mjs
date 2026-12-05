/**
 * Pings the IndexNow API so Bing, Yandex, and other participating engines
 * recrawl changed/new URLs within minutes instead of waiting for a crawl.
 *
 * The key is NOT hard-coded here — it is derived from the hosted key file in
 * public/ (the single source of truth, also served at the site root), so the
 * script and the verification file can never disagree.
 *
 * Usage:
 *   node scripts/indexnow.mjs                 # submit every URL in dist/sitemap.xml
 *   node scripts/indexnow.mjs --priority      # submit docs/seo/priority-urls-to-submit.txt
 *   node scripts/indexnow.mjs /pricing /blog  # submit specific paths (origin prepended)
 *   node scripts/indexnow.mjs --dry-run       # print the payload, send nothing
 *   node scripts/indexnow.mjs --file urls.txt # submit URLs listed in a file
 *
 * Exit code is non-zero if IndexNow rejects the request, so it is CI-safe.
 */
import { readFileSync, readdirSync, existsSync } from 'fs'
import path from 'path'

const root = process.cwd()
const SITE_ORIGIN = 'https://www.agrimanagerx.com'
const HOST = new URL(SITE_ORIGIN).host // www.agrimanagerx.com
// Generic endpoint — forwards the notification to all participating engines.
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/indexnow'

/** Find the hosted IndexNow key: a 32-hex-char .txt file in public/. */
function resolveKey() {
  const publicDir = path.resolve(root, 'public')
  const match = readdirSync(publicDir).find((f) => /^[0-9a-f]{32}\.txt$/i.test(f))
  if (!match) {
    throw new Error('No IndexNow key file found in public/ (expected a 32-hex-character .txt file).')
  }
  const key = match.replace(/\.txt$/i, '')
  const contents = readFileSync(path.join(publicDir, match), 'utf-8').trim()
  if (contents !== key) {
    throw new Error(`Key file ${match} content ("${contents}") does not match its filename ("${key}").`)
  }
  return { key, keyLocation: `${SITE_ORIGIN}/${match}` }
}

function urlsFromSitemap() {
  const sitemap = path.resolve(root, 'dist/sitemap.xml')
  if (!existsSync(sitemap)) {
    throw new Error('dist/sitemap.xml not found — run `npm run build:production` first, or pass --priority / explicit URLs.')
  }
  const xml = readFileSync(sitemap, 'utf-8')
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
}

function urlsFromFile(file) {
  return readFileSync(path.resolve(root, file), 'utf-8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
}

function normalize(u) {
  if (u.startsWith('http://') || u.startsWith('https://')) return u
  return `${SITE_ORIGIN}${u.startsWith('/') ? '' : '/'}${u}`
}

async function main() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const usePriority = args.includes('--priority')
  const fileIdx = args.indexOf('--file')
  const explicit = args.filter((a) => !a.startsWith('--') && a !== (fileIdx >= 0 ? args[fileIdx + 1] : undefined))

  const { key, keyLocation } = resolveKey()

  let urls
  if (explicit.length) urls = explicit.map(normalize)
  else if (fileIdx >= 0) urls = urlsFromFile(args[fileIdx + 1]).map(normalize)
  else if (usePriority) urls = urlsFromFile('docs/seo/priority-urls-to-submit.txt').map(normalize)
  else urls = urlsFromSitemap()

  // Dedupe and keep only on-host URLs (IndexNow rejects cross-host lists).
  urls = [...new Set(urls)].filter((u) => {
    try { return new URL(u).host === HOST } catch { return false }
  })

  if (!urls.length) {
    console.error('[indexnow] No URLs to submit.')
    process.exit(1)
  }

  const payload = { host: HOST, key, keyLocation, urlList: urls }

  console.log(`[indexnow] endpoint   ${ENDPOINT}`)
  console.log(`[indexnow] key        ${key}`)
  console.log(`[indexnow] keyLocation ${keyLocation}`)
  console.log(`[indexnow] urls        ${urls.length}`)

  if (dryRun) {
    console.log('[indexnow] --dry-run: not sending. Payload:')
    console.log(JSON.stringify(payload, null, 2))
    return
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  })
  const body = await res.text()

  // IndexNow: 200 OK and 202 Accepted both mean success.
  if (res.status === 200 || res.status === 202) {
    console.log(`[indexnow] ✓ submitted ${urls.length} URLs (HTTP ${res.status})`)
    return
  }
  console.error(`[indexnow] ✗ HTTP ${res.status} — ${body || '(no body)'}`)
  if (res.status === 403) {
    console.error('[indexnow] 403 usually means the key file is not reachable at keyLocation yet — deploy first and confirm it returns the bare key.')
  }
  process.exit(1)
}

main().catch((err) => {
  console.error('[indexnow] failed:', err.message)
  process.exit(1)
})

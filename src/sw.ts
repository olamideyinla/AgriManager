/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches, matchPrecache } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkOnly, CacheFirst, NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
}

// Background Sync API types (not yet in TypeScript's standard webworker lib)
interface SyncEvent extends ExtendableEvent { readonly tag: string; readonly lastChance: boolean }
interface PeriodicSyncEvent extends ExtendableEvent { readonly tag: string }

// Navigation documents (the prerendered marketing pages + the app shell) use
// NetworkFirst, registered BEFORE the precache route so it wins for navigations.
// Reason: precaching HTML meant a returning visitor was served the *previous*
// deploy's page from cache (the old homepage), and only got the new one after the
// SW updated on a later load. NetworkFirst fetches the freshly deployed HTML when
// online, so the page is never stale; the precached copy is the offline fallback.
registerRoute(
  ({ request }: { request: Request }) => request.mode === 'navigate',
  new NetworkFirst({
    cacheName: 'pages',
    networkTimeoutSeconds: 3,
    plugins: [
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 7 }),
      {
        // Offline (and not yet in the runtime 'pages' cache) → serve the
        // precached document for this URL, falling back to the homepage shell.
        handlerDidError: async ({ request }) =>
          (await matchPrecache(request)) ??
          (await matchPrecache('/index.html')) ??
          Response.error(),
      },
    ],
  }),
)

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// P5 (G6): do NOT skipWaiting on install. A new SW must WAIT so the app can show
// the "Update available" prompt (UpdateBanner) and the user reloads on their own
// terms — otherwise the JS is swapped under an already-open tab, which both caused
// the "one device stuck on old code" confusion and risks chunk-load errors. The
// skip happens only when the app posts SKIP_WAITING (handler below), i.e. after the
// user clicks Refresh.
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()) })

// Supabase API (auth + REST + RPC): always go straight to the network, never
// cache. The app is offline-first via IndexedDB (Dexie) and never renders from
// cached Supabase responses, so caching them adds nothing — but the previous
// NetworkFirst strategy imposed a 10s network timeout that aborted sync on
// slower mobile connections (fine on laptop Wi-Fi), surfacing as a dashboard
// "Sync error". NetworkOnly lets the sync engine own retries/offline handling.
registerRoute(
  ({ url }: { url: URL }) => url.hostname.includes('.supabase.co'),
  new NetworkOnly(),
)

// Runtime caching: images
registerRoute(
  ({ request }: { request: Request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'images-cache',
    plugins: [
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 }),
    ],
  }),
)

// ── SW Update ─────────────────────────────────────────────────────────────────

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

// ── Background Sync ───────────────────────────────────────────────────────────

self.addEventListener('sync', (event) => {
  if ((event as SyncEvent).tag === 'push-pending-data') {
    (event as SyncEvent).waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) =>
        clients.forEach((c) => c.postMessage({ type: 'BG_SYNC_REQUESTED' })),
      ),
    )
  }
})

// ── Periodic Background Sync ──────────────────────────────────────────────────

self.addEventListener('periodicsync', (event) => {
  if ((event as PeriodicSyncEvent).tag === 'sync-farm-data') {
    (event as PeriodicSyncEvent).waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) =>
        clients.forEach((c) => c.postMessage({ type: 'PERIODIC_SYNC_REQUESTED' })),
      ),
    )
  }
})

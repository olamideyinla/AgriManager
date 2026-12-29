import { useRegisterSW } from 'virtual:pwa-register/react'

// How often an open tab re-checks the server for a newer service worker.
// Long-open desktop tabs otherwise keep running the JS they loaded at open time
// (so a fresh deploy — e.g. renamed nav items — doesn't appear until a manual
// reload). Polling surfaces the "Update available" banner within a minute.
const UPDATE_CHECK_INTERVAL_MS = 60_000

export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      setInterval(() => {
        // Ignore transient network failures — it retries on the next tick.
        registration.update().catch(() => {})
      }, UPDATE_CHECK_INTERVAL_MS)
    },
  })

  if (!needRefresh) return null

  return (
    <div className="bg-primary-600 text-white px-4 py-2 flex items-center justify-between gap-3 animate-slide-down">
      <span className="text-sm font-medium">Update available</span>
      <button
        onClick={() => updateServiceWorker(true)}
        className="text-sm font-semibold text-accent shrink-0 underline"
      >
        Refresh
      </button>
    </div>
  )
}

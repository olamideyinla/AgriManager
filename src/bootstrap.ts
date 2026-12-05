// Shared bootstrap for both entry bundles (marketing + app): global styles,
// PWA install-prompt capture, and service-worker registration. Imported first
// by each entry so the behaviour is identical regardless of which bundle loads.
import './styles/index.css'

// PWA install prompt (fires before React mounts; InstallPrompt reads this later).
;(window as unknown as { __pwaInstallPrompt: unknown }).__pwaInstallPrompt = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ;(window as unknown as { __pwaInstallPrompt: unknown }).__pwaInstallPrompt = e
})

// Service worker — best-effort, after load (benefits the marketing PWA and app).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // best-effort; app works without it
    })
  })
}

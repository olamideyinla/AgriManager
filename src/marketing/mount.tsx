import '../bootstrap'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import MarketingApp from './MarketingApp'

// Hydrate (not createRoot().render) so React ADOPTS the prerendered DOM instead of
// discarding and repainting it — keeping the hero H1 from the static HTML on screen
// and collapsing LCP toward FCP. Requires MarketingApp to render the same tree the
// prerender produced (eager pages, no Suspense fallback, deterministic currency).
//
// In dev (and any prerender-failed fallback) #root is empty, so there's nothing to
// hydrate — fall back to a normal client render there.
const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <MarketingApp />
  </StrictMode>
)

if (root.hasChildNodes()) {
  hydrateRoot(root, app)
} else {
  createRoot(root).render(app)
}

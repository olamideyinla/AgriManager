import '../bootstrap'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import MarketingApp from './MarketingApp'

// Marketing entry bundle — referenced by index.html (and every prerendered
// marketing page). Deliberately excludes the app's Supabase/Dexie/sync/Query
// stack; Supabase loads on demand only when a marketing form is submitted.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MarketingApp />
  </StrictMode>,
)

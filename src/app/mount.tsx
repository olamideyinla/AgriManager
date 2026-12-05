import '../bootstrap'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '../App'
import { env } from '../core/config/env'

// The full authenticated app bundle. Imported by main.tsx only on app/auth
// routes, so its heavy deps (Supabase, Dexie, sync, React Query) never load on
// the prerendered marketing pages.

// ── Sentry error tracking ─────────────────────────────────────────────────────
// Loaded on demand, only when a DSN is set (production has none today).
if (env.sentryDsn) {
  import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn: env.sentryDsn,
      environment: env.environment,
      release: `agri-manager@${env.appVersion}`,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: env.isProduction ? 0.1 : 0,
      replaysOnErrorSampleRate: 1.0,
      beforeSend(event) {
        if (event.request?.headers) {
          delete event.request.headers['Authorization']
        }
        return event
      },
    })
  })
}

// ── React Query ───────────────────────────────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error: unknown) => {
        const status = (error as { status?: number })?.status
        if (status != null && status >= 400 && status < 500) return false
        return failureCount < 2
      },
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)

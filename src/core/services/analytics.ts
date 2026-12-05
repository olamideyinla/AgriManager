/**
 * Product analytics.
 *
 * Events are sent to BOTH providers when configured, so you can run
 * privacy-first Plausible and Google Analytics 4 side by side:
 *   - Plausible: loaded via <script> in index.html when VITE_PLAUSIBLE_DOMAIN is set.
 *   - GA4 (gtag): loaded via <script> in index.html when VITE_GA4_MEASUREMENT_ID is set.
 * Both script tags are injected at build time by the vite transformIndexHtml
 * plugin in vite.config.ts. In development, or when neither is configured, all
 * calls are no-ops.
 */

declare global {
  interface Window {
    plausible?: (
      event: string,
      options?: { props?: Record<string, string | number | boolean> },
    ) => void
    gtag?: (...args: unknown[]) => void
  }
}

export type AnalyticsEvent =
  | 'app_opened'
  | 'data_entered'
  | 'report_generated'
  | 'sync_completed'
  | 'sync_failed'
  | 'install_prompt_accepted'
  | 'install_prompt_dismissed'
  | 'offline_session_started'
  | 'entry_saved'
  | 'alert_triggered'
  | 'export_csv'
  | 'export_pdf'

export function trackEvent(
  event: AnalyticsEvent,
  props?: Record<string, string | number | boolean>,
) {
  sendEvent(event, props)
}

/**
 * Low-level dispatcher shared with the marketing-site tracker
 * (shared/utils/analytics.ts). Fans a named event out to every configured
 * provider. Never throws.
 */
export function sendEvent(event: string, props?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return
  try {
    if (typeof window.plausible === 'function') {
      window.plausible(event, props ? { props } : undefined)
    }
  } catch {
    // non-fatal
  }
  try {
    if (typeof window.gtag === 'function') {
      // GA4 custom event: event name + flat params.
      window.gtag('event', event, props ?? {})
    }
  } catch {
    // non-fatal
  }
}

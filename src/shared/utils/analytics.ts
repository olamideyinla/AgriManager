import { sendEvent } from '../../core/services/analytics'

/**
 * Marketing-site event tracker. Thin wrapper over the shared dispatcher so
 * landing-page CTA clicks reach Plausible and GA4 through the same path as
 * in-app events. Accepts free-form event names (e.g. 'CTA Click').
 */
export function trackEvent(name: string, props?: Record<string, string | number>) {
  sendEvent(name, props)
}

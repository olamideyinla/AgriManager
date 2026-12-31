/**
 * Correlation id for tracing one client action (a sync cycle, an edge
 * function call) through both the browser console and server-side logs.
 * Pass as the `X-Request-Id` header on functions.invoke() calls — the
 * matching function reads it via supabase/functions/_shared/request-id.ts.
 */
export function newRequestId(): string {
  return crypto.randomUUID()
}

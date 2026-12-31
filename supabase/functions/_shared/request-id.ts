/**
 * Correlation id for tracing one client action through this function's logs.
 * Reads the client's `X-Request-Id` header (set by src/shared/utils/request-id.ts
 * on every functions.invoke() call); generates one if absent (e.g. a curl/server
 * call) so every invocation is still traceable in `supabase functions logs`.
 */
export function getRequestId(req: Request): string {
  return req.headers.get('x-request-id') ?? crypto.randomUUID()
}

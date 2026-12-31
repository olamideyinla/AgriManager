/**
 * AgriManagerX — shared CORS headers.
 *
 * Any function called directly from the browser (not just server-to-server /
 * curl) needs this — a plain fetch() without it silently fails the preflight
 * with no useful error in the Response, only in devtools' console. Caught via
 * a real signup through the live app: the browser's OPTIONS preflight to
 * send-welcome-email had no Access-Control-Allow-Origin, so the whole call
 * never got past CORS — curl-only testing had masked this (curl doesn't
 * enforce CORS at all).
 */
export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-request-id',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function withCors(init?: ResponseInit): ResponseInit {
  return { ...init, headers: { ...corsHeaders, ...(init?.headers ?? {}) } }
}

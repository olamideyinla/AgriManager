/**
 * AgriManagerX — shared caller-auth helpers.
 *
 * Supabase's platform-level JWT check (verify_jwt:true, the default) only
 * verifies the token is a VALID Supabase JWT — the public anon key passes it
 * too. For functions meant to be triggered only by a trusted scheduler
 * (pg_cron via pg_net), that's not enough: anyone holding the anon key
 * (bundled in the client, not a secret) could otherwise invoke them directly
 * and repeatedly. This checks the JWT's own `role` claim is `service_role`.
 */
export function isServiceRoleCaller(req: Request): boolean {
  const auth = req.headers.get('Authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json).role === 'service_role'
  } catch {
    return false
  }
}

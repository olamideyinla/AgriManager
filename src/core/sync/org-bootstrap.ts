import { supabase } from '../config/supabase'
import { db } from '../database/db'

/**
 * Ensures the owner's organization and `app_users` profile exist on the server.
 *
 * A brand-new user can't create these two rows through RLS (chicken-and-egg:
 * get_user_org_id() is null before the profile exists), so they are created by
 * the SECURITY DEFINER RPC `create_organization_for_owner` (migration 034).
 * Once created server-side, the local rows are marked `synced` so the generic
 * sync engine never attempts the previously-failing INSERT; later edits re-mark
 * them `pending` and sync normally via the org_insert/org_update/users_insert
 * policies.
 *
 * Safe to call on every sign-up and sign-in:
 *   - no-op if nothing was seeded locally (e.g. an invited member on a new
 *     device, whose rows arrive via pull),
 *   - only the owner bootstraps the org (invited members are created by the
 *     owner through the normal flow),
 *   - no-op once the local owner profile is already `synced`,
 *   - the RPC itself is idempotent and refuses org takeover.
 *
 * Returns true if it actually performed the bootstrap (so the caller can kick
 * off a sync to clear the error), false if it was a no-op.
 */
export async function ensureOrgBootstrapped(userId: string): Promise<boolean> {
  const appUser = await db.appUsers.get(userId)
  if (!appUser) return false
  if (appUser.role !== 'owner') return false
  if (appUser.syncStatus === 'synced') return false

  const org = await db.organizations.get(appUser.organizationId)
  if (!org) return false

  const { error } = await supabase.rpc('create_organization_for_owner', {
    p_org_id: org.id,
    p_org_name: org.name,
    p_country: org.country ?? null,
    p_currency: org.currency,
    p_default_unit_system: org.defaultUnitSystem,
    p_user_email: appUser.email ?? null,
    p_user_full_name: appUser.fullName ?? null,
  })
  if (error) throw error

  await db.organizations.update(org.id, { syncStatus: 'synced' })
  await db.appUsers.update(userId, { syncStatus: 'synced' })
  return true
}

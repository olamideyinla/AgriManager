import { supabase } from '../config/supabase'
import { db } from '../database/db'
import { SYNC_ORDER } from './table-config'

/**
 * Phantom-org self-heal.
 *
 * A device that seeded a local organization before `resolveOwnerProfile` existed
 * (fresh install / "Clear Local Data" for a RETURNING owner) ends up with a local
 * org id that doesn't match the user's real org on the server. Every push then
 * fails the RLS `WITH CHECK (organization_id = get_user_org_id())` with Postgres
 * 42501, so the device's data (production units, records, alerts…) is trapped
 * locally and never reaches the server — it shows on that phone but nowhere else.
 *
 * `resolveOwnerProfile` only runs when a device has NO local profile, so a device
 * already holding the phantom org never self-corrects. This routine does: on
 * sign-in it compares the local org id with the server's authoritative org id
 * (the user's own `app_users.organization_id`, readable via the `users_select`
 * policy), and if they differ it re-keys all local org-scoped rows onto the real
 * org id and re-queues everything for push. The next sync then lands the trapped
 * data on the server.
 *
 * Safe by construction: it only acts when the server returns a DIFFERENT org id
 * for this user (a confirmed phantom). For a correctly-synced device the ids
 * match and it is a no-op; for a brand-new owner the server has no row yet
 * (null) and it defers to the normal bootstrap path. Idempotent — once healed,
 * local and server ids match and it never runs again.
 */

type AnyTable = {
  toArray(): Promise<Record<string, unknown>[]>
  bulkPut(rows: Record<string, unknown>[]): Promise<unknown>
  get(id: string): Promise<Record<string, unknown> | undefined>
  put(row: Record<string, unknown>): Promise<unknown>
  delete(id: string): Promise<unknown>
  update(id: string, changes: Record<string, unknown>): Promise<unknown>
}

const table = (name: string): AnyTable | undefined =>
  (db as unknown as Record<string, AnyTable>)[name]

export interface PhantomHealResult {
  healed: boolean
  from?: string
  to?: string
  rekeyed?: number
}

export async function reconcilePhantomOrg(userId: string): Promise<PhantomHealResult> {
  // ── 1. Authoritative org id from the server ────────────────────────────────
  // The user's own app_users row is readable (users_select: organization_id =
  // get_user_org_id(), which resolves from that very row). Offline/RLS failure →
  // bail quietly and retry on the next sign-in.
  let serverOrgId: string | null
  try {
    const { data, error } = await supabase
      .from('app_users')
      .select('organization_id')
      .eq('id', userId)
      .maybeSingle()
    if (error) return { healed: false }
    serverOrgId = (data?.organization_id as string | undefined) ?? null
  } catch {
    return { healed: false }
  }
  if (!serverOrgId) return { healed: false } // brand-new owner → bootstrap handles it

  // ── 2. Compare to the local org ────────────────────────────────────────────
  const localUser = await db.appUsers.get(userId)
  if (!localUser || localUser.role !== 'owner') return { healed: false }
  const localOrgId = localUser.organizationId
  if (!localOrgId || localOrgId === serverOrgId) return { healed: false } // not phantom

  // ── 3. Phantom confirmed — re-key local data from the phantom id to the real id
  const ts = new Date().toISOString()
  let rekeyed = 0

  for (const tableName of SYNC_ORDER) {
    if (tableName === 'organizations' || tableName === 'appUsers') continue // handled below
    const t = table(tableName)
    if (!t) continue
    const rows = await t.toArray()
    const updates: Record<string, unknown>[] = []
    for (const row of rows) {
      const ownsPhantom = row.organizationId === localOrgId
      // Re-key direct org references; also re-queue any not-yet-synced row (it was
      // part of the trapped set — enterprises/records chain to the org via the
      // re-keyed farm location, so they just need a fresh push).
      if (ownsPhantom) {
        updates.push({ ...row, organizationId: serverOrgId, syncStatus: 'pending', updatedAt: ts })
        rekeyed++
      } else if (row.syncStatus !== 'synced') {
        updates.push({ ...row, syncStatus: 'pending', updatedAt: ts })
        rekeyed++
      }
    }
    if (updates.length) await t.bulkPut(updates)
  }

  // ── 4. organizations: adopt the real org id locally, drop the phantom ───────
  const phantom = await db.organizations.get(localOrgId)
  const realOrg = await db.organizations.get(serverOrgId)
  if (!realOrg && phantom) {
    await db.organizations.put({ ...phantom, id: serverOrgId, syncStatus: 'synced', updatedAt: ts })
  }
  if (phantom) await db.organizations.delete(localOrgId)

  // ── 5. appUsers: point the local owner at the real org (server already has it)
  await db.appUsers.update(userId, {
    organizationId: serverOrgId,
    syncStatus: 'synced',
    updatedAt: ts,
  })

  return { healed: true, from: localOrgId, to: serverOrgId, rekeyed }
}

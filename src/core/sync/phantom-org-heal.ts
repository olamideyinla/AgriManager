import { supabase } from '../config/supabase'
import { db, type SyncProblem } from '../database/db'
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

// Chain tables whose 42501 means an enterprise/record couldn't attach server-side.
const CHAIN_RLS_TABLES = new Set([
  'enterpriseInstances', 'layerDailyRecords', 'broilerDailyRecords', 'cattleDailyRecords',
  'fishDailyRecords', 'pigDailyRecords', 'rabbitDailyRecords', 'customAnimalDailyRecords',
  'cropActivityRecords',
])

const DAILY_RECORD_TABLES = [
  'layerDailyRecords', 'broilerDailyRecords', 'cattleDailyRecords', 'fishDailyRecords',
  'pigDailyRecords', 'rabbitDailyRecords', 'customAnimalDailyRecords', 'cropActivityRecords',
]

export interface ChainRecoverResult {
  recovered: boolean
  requeued?: number
}

/**
 * Recover enterprises/records that the server rejects with 42501 even though the
 * org, role and farm chain are valid — i.e. the enterprise's infrastructure (or
 * its farm location) never actually reached the server, so the
 * `infrastructure_id IN (… farm_locations WHERE organization_id = get_user_org_id())`
 * check fails. Re-queues the WHOLE local chain (farm locations → infrastructures →
 * enterprises → daily records) so the foundation re-pushes first (in SYNC_ORDER)
 * and the dependent rows then pass. Upserts are idempotent, so rows already on the
 * server are harmless no-ops; the genuinely-missing ones get created.
 *
 * Gated on an actual 42501 against a chain table, so it never churns for a
 * healthy device. Idempotent — once the data lands the problems clear and it
 * stops firing.
 */
export async function recoverRlsBlockedChain(userId: string): Promise<ChainRecoverResult> {
  // Only act if something is genuinely RLS-blocked on a chain table.
  let problems: { id: string; tableName: string; code?: string }[]
  try {
    problems = await db.syncProblems.toArray()
  } catch {
    return { recovered: false }
  }
  const hasChainRls = problems.some(p => p.code === '42501' && CHAIN_RLS_TABLES.has(p.tableName))
  if (!hasChainRls) return { recovered: false }

  const user = await db.appUsers.get(userId)
  if (!user) return { recovered: false }
  const orgId = user.organizationId

  const ts = new Date().toISOString()
  let requeued = 0
  const clearProblem = async (tableName: string, id: string) => {
    await db.syncProblems.delete(`${tableName}:${id}`)
  }

  // Foundation: re-push every farm location + infrastructure of this org, so a
  // missing one lands before the enterprises that depend on it.
  const locs = await db.farmLocations.where('organizationId').equals(orgId).toArray()
  const locIds = new Set(locs.map(l => l.id))
  for (const l of locs) {
    await db.farmLocations.update(l.id, { syncStatus: 'pending', updatedAt: ts })
    await clearProblem('farmLocations', l.id)
    requeued++
  }
  const allInfra = await db.infrastructures.toArray()
  const orgInfra = allInfra.filter(i => locIds.has(i.farmLocationId as string))
  const orgInfraIds = new Set(orgInfra.map(i => i.id))
  for (const i of orgInfra) {
    await db.infrastructures.update(i.id as string, { syncStatus: 'pending', updatedAt: ts })
    await clearProblem('infrastructures', i.id as string)
    requeued++
  }

  // Ask the SERVER which infrastructures actually exist (don't trust the local
  // "synced" flag — churn left local infra marked synced that never landed). The
  // RLS reject means the unit's infrastructure_id isn't among these.
  let serverInfraIds = new Set<string>()
  try {
    const { data, error } = await supabase.from('infrastructures').select('id')
    if (!error && Array.isArray(data)) serverInfraIds = new Set(data.map((r) => (r as { id: string }).id))
  } catch { /* offline — fall back to re-queue only */ }
  // A target infra that the server confirms AND belongs to this org locally, to
  // re-attach any unit stranded on a phantom infra.
  const target =
    [...serverInfraIds].find((id) => orgInfraIds.has(id)) ?? [...serverInfraIds][0]

  // Enterprises under this org → re-queue, and if a unit points at an infra the
  // SERVER doesn't have, re-point it to a confirmed one so the insert passes.
  const allEnt = await db.enterpriseInstances.toArray()
  const orgEnt = allEnt.filter(
    (e) => orgInfraIds.has(e.infrastructureId as string) || e.syncStatus === 'error',
  )
  const orgEntIds = new Set(orgEnt.map(e => e.id))
  for (const e of orgEnt) {
    const patch: Record<string, unknown> = { syncStatus: 'pending', updatedAt: ts }
    if (target && serverInfraIds.size > 0 && !serverInfraIds.has(e.infrastructureId as string)) {
      patch.infrastructureId = target
    }
    await db.enterpriseInstances.update(e.id as string, patch)
    await clearProblem('enterpriseInstances', e.id as string)
    requeued++
  }

  // Daily records belonging to those enterprises → re-push.
  for (const tableName of DAILY_RECORD_TABLES) {
    const t = table(tableName)
    if (!t) continue
    const rows = await t.toArray()
    for (const r of rows) {
      if (orgEntIds.has(r.enterpriseInstanceId as string) && r.syncStatus !== 'synced') {
        await t.put({ ...r, syncStatus: 'pending', updatedAt: ts })
        await clearProblem(tableName, r.id as string)
        requeued++
      }
    }
  }

  return { recovered: true, requeued }
}

export interface QuotaDuplicateRecoverResult {
  recovered: boolean
  requeued?: number
}

/**
 * Recover a farm location permanently stuck behind the free-tier location quota
 * (Postgres P0001 from `enforce_location_limit`, migration 054) by merging it
 * into the org's existing synced location instead of trying to push it as a
 * 2nd row forever.
 *
 * Root cause: `reconcilePhantomOrg` re-keys every org-scoped local row onto the
 * real org id, including a device's own phantom farm location — but it never
 * checks whether the real org already has one on the server. On a free-tier
 * org (quota 1) that phantom location can then never land: every sync re-tries
 * the same push and gets the same P0001, permanently trapping its whole local
 * descendant chain (infrastructures → enterprise instances → daily records)
 * behind it. Observed live: 2 production accounts stuck exactly this way,
 * surfaced via admin sync-health as a `farmLocations` / P0001 error with a
 * growing "pending" count behind it.
 *
 * Fix: confirm (against the server, not just a local flag) that the org
 * already has a DIFFERENT, really-synced location, then re-point every local
 * descendant of the stuck location onto that one and drop the now-redundant
 * duplicate locally — never deletes anything the server has. If no other
 * synced location is confirmed, this is left alone (e.g. a deliberate
 * attempted 2nd location via direct API access, which should correctly stay
 * blocked for the user to resolve by upgrading).
 *
 * Gated on an actual P0001 quarantined specifically against `farmLocations`;
 * never fires for a healthy device.
 */
export async function recoverQuotaBlockedLocation(userId: string): Promise<QuotaDuplicateRecoverResult> {
  let problems: SyncProblem[]
  try {
    problems = await db.syncProblems.toArray()
  } catch {
    return { recovered: false }
  }
  const stuckLocations = problems.filter(p => p.tableName === 'farmLocations' && p.code === 'P0001')
  if (stuckLocations.length === 0) return { recovered: false }

  const user = await db.appUsers.get(userId)
  if (!user) return { recovered: false }
  const orgId = user.organizationId

  let serverLocationIds = new Set<string>()
  try {
    const { data, error } = await supabase.from('farm_locations').select('id').eq('organization_id', orgId)
    if (!error && Array.isArray(data)) serverLocationIds = new Set(data.map((r) => (r as { id: string }).id))
  } catch {
    return { recovered: false } // offline — try again next sync
  }

  const ts = new Date().toISOString()
  let requeued = 0
  let recovered = false

  for (const stuck of stuckLocations) {
    const target = [...serverLocationIds].find((id) => id !== stuck.recordId)
    if (!target) continue // no confirmed synced sibling to merge into — leave quarantined

    const infra = await db.infrastructures.where('farmLocationId').equals(stuck.recordId).toArray()
    const infraIds = new Set(infra.map((i) => i.id))
    for (const i of infra) {
      await db.infrastructures.update(i.id as string, {
        farmLocationId: target, syncStatus: 'pending', updatedAt: ts,
      })
      requeued++
    }

    const allEnt = await db.enterpriseInstances.toArray()
    const ent = allEnt.filter((e) => infraIds.has(e.infrastructureId as string))
    const entIds = new Set(ent.map((e) => e.id))
    for (const e of ent) {
      await db.enterpriseInstances.update(e.id as string, { syncStatus: 'pending', updatedAt: ts })
      requeued++
    }

    for (const tableName of DAILY_RECORD_TABLES) {
      const t = table(tableName)
      if (!t) continue
      const rows = await t.toArray()
      for (const r of rows) {
        if (entIds.has(r.enterpriseInstanceId as string) && r.syncStatus !== 'synced') {
          await t.put({ ...r, syncStatus: 'pending', updatedAt: ts })
          requeued++
        }
      }
    }

    await db.farmLocations.delete(stuck.recordId)
    await db.syncProblems.delete(`farmLocations:${stuck.recordId}`)
    recovered = true
  }

  return { recovered, requeued }
}

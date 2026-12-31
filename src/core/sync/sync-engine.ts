import { supabase } from '../config/supabase'
import { newRequestId } from '../../shared/utils/request-id'
import { db, type Tombstone, type SyncProblem } from '../database/db'
import { useSyncStore } from '../../stores/sync-store'
import { conflictResolver } from './conflict-resolver'
import { reconcilePhantomOrg, recoverRlsBlockedChain, recoverQuotaBlockedLocation } from './phantom-org-heal'
import { webLocksFallback } from './web-locks-fallback'
import {
  SYNC_ORDER,
  TABLE_SUPABASE_NAME,
  INDEXED_SYNC_STATUS_TABLES,
  toSupabaseRecord,
  fromSupabaseRecord,
  type SyncTableName,
} from './table-config'

const PUSH_CHUNK_SIZE = 100
const PULL_PAGE_SIZE = 500

// Optional foreign-key columns we can safely null when the server rejects a row
// with a 23503 (foreign_key_violation). The reference is informational and is
// already broken server-side (the parent isn't there), so nulling it lets the
// row sync instead of staying "stuck" forever. Only list FKs that are nullable
// in the schema AND optional in the app model.
// constraint = the `<column>_fkey` suffix of the Postgres FK (matched against the
// error text); field = the camelCase column on the local record to null. Only
// columns that are OPTIONAL in the model (nullable in the schema) are listed —
// never a required FK, whose absence should stay quarantined for the user to fix.
const OPTIONAL_FK_REPAIRS: Partial<Record<SyncTableName, { constraint: string; field: string }[]>> = {
  inventoryTransactions: [
    { constraint: 'enterprise_instance_id_fkey', field: 'enterpriseInstanceId' },
    { constraint: 'supplier_id_fkey',            field: 'supplierId' },
  ],
  financialTransactions: [
    { constraint: 'enterprise_instance_id_fkey', field: 'enterpriseInstanceId' },
    { constraint: 'counterparty_id_fkey',        field: 'counterpartyId' },
  ],
  recurringTransactions: [
    { constraint: 'enterprise_instance_id_fkey', field: 'enterpriseInstanceId' },
  ],
  purchaseOrders: [
    { constraint: 'supplier_id_fkey',            field: 'supplierId' },
  ],
  purchaseOrderItems: [
    { constraint: 'inventory_item_id_fkey',      field: 'inventoryItemId' },
  ],
  animalRecords: [
    { constraint: 'sire_id_fkey',                field: 'sireId' },
    { constraint: 'dam_id_fkey',                 field: 'damId' },
  ],
  reproductiveEvents: [
    { constraint: 'animal_id_fkey',              field: 'animalId' },
  ],
}

/** Postgres foreign_key_violation. */
const FK_VIOLATION_CODE = '23503'
/** Postgres insufficient_privilege (RLS rejection). */
const RLS_VIOLATION_CODE = '42501'
/** Postgres invalid_text_representation (e.g. a non-UUID string in a uuid column). */
const INVALID_UUID_CODE = '22P02'

/**
 * True when a 22P02 names this record's OWN id as the bad value — a legacy
 * local row minted before `newId()` standardized on `crypto.randomUUID()`
 * (old nanoid-style ids), which a uuid-typed column will reject forever. Scoped
 * to the record's own id (not just any 22P02) so a genuinely bad user-entered
 * field elsewhere doesn't get silently re-minted away instead of surfaced.
 */
function isOwnIdMalformed(record: Record<string, unknown>, error: unknown): boolean {
  if (!(error && typeof error === 'object')) return false
  const e = error as Record<string, unknown>
  if (String(e.code ?? '') !== INVALID_UUID_CODE) return false
  return String(e.message ?? '').includes(`"${String(record.id)}"`)
}

// ── Id-collision self-repair ────────────────────────────────────────────────────
// Offline-first ids are client-minted, so a record's id can collide with a row
// that already exists on the server under ANOTHER account/org (classic leftover
// of the phantom-org era: an early partial sync parked rows under an org this
// user can no longer touch). An upsert on such an id turns into an UPDATE of an
// invisible row → 42501 (or a silent 0-row no-op), and the record can NEVER sync
// under its current id — so we retry it under a FRESH id and re-key its local
// children. Identity-critical tables (organizations, appUsers) are excluded.
const REMINT_EXCLUDED = new Set<SyncTableName>(['organizations', 'appUsers'] as SyncTableName[])

// RC-6: child table → its REQUIRED parent, as { table, fk } (camelCase). Used to
// defer a child push until its parent row is confirmed synced, so a half-pushed
// chain (parent not yet on the server) never fires a doomed 42501 on the child.
// Only required single-parent relationships are listed.
const PARENT_FK_MAP: Partial<Record<SyncTableName, { table: SyncTableName; fk: string }>> = {
  infrastructures:            { table: 'farmLocations',      fk: 'farmLocationId' },
  enterpriseInstances:        { table: 'infrastructures',    fk: 'infrastructureId' },
  layerDailyRecords:          { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  broilerDailyRecords:        { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  cattleDailyRecords:         { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  fishDailyRecords:           { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  pigDailyRecords:            { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  rabbitDailyRecords:         { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  customAnimalDailyRecords:   { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  cropActivityRecords:        { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  animalRecords:              { table: 'enterpriseInstances', fk: 'enterpriseInstanceId' },
  purchaseOrderItems:         { table: 'purchaseOrders',      fk: 'purchaseOrderId' },
  invoiceItems:               { table: 'invoices',            fk: 'invoiceId' },
  invoicePayments:            { table: 'invoices',            fk: 'invoiceId' },
}

/** parent table → children that reference it, as [childTable, fkField] (camelCase). */
const CHILD_FK_MAP: Partial<Record<SyncTableName, [SyncTableName, string][]>> = {
  farmLocations: [['infrastructures', 'farmLocationId']],
  infrastructures: [['enterpriseInstances', 'infrastructureId']],
  enterpriseInstances: [
    ['layerDailyRecords', 'enterpriseInstanceId'],
    ['broilerDailyRecords', 'enterpriseInstanceId'],
    ['cattleDailyRecords', 'enterpriseInstanceId'],
    ['fishDailyRecords', 'enterpriseInstanceId'],
    ['pigDailyRecords', 'enterpriseInstanceId'],
    ['rabbitDailyRecords', 'enterpriseInstanceId'],
    ['customAnimalDailyRecords', 'enterpriseInstanceId'],
    ['cropActivityRecords', 'enterpriseInstanceId'],
    ['batchCloseouts', 'enterpriseInstanceId'],
    ['animalRecords', 'enterpriseInstanceId'],
    ['enterpriseBudgets', 'enterpriseInstanceId'],
    ['reproductiveEvents', 'enterpriseInstanceId'],
    ['withdrawalRecords', 'enterpriseInstanceId'],
  ] as [SyncTableName, string][],
  inventoryItems: [['inventoryTransactions', 'inventoryItemId'] as [SyncTableName, string]],
  purchaseOrders: [['purchaseOrderItems', 'purchaseOrderId'] as [SyncTableName, string]],
  invoices: [
    ['invoiceItems', 'invoiceId'],
    ['invoicePayments', 'invoiceId'],
  ] as [SyncTableName, string][],
}

// ── Type-safe db table accessor ────────────────────────────────────────────────

type SyncTable = {
  where(field: string): { equals(v: unknown): { toArray(): Promise<Record<string, unknown>[]>; count(): Promise<number> } }
  toArray(): Promise<Record<string, unknown>[]>
  get(id: string): Promise<Record<string, unknown> | undefined>
  put(record: Record<string, unknown>): Promise<string | number>
  bulkPut(records: Record<string, unknown>[]): Promise<string | number>
  delete(id: string): Promise<void>
}

function getDbTable(name: SyncTableName): SyncTable {
  return (db as unknown as Record<SyncTableName, SyncTable>)[name]
}

// ── 3-way-merge base snapshots (P3 / G3) ─────────────────────────────────────────
// The last server-synced snapshot of a record, so a later concurrent edit can be
// merged field-by-field instead of clobbered. Written whenever the engine accepts a
// server state (pull) or confirms a push; read when reconciling a pending record.

const baseKey = (tableName: SyncTableName, id: string) => `${tableName}:${id}`

async function setBase(tableName: SyncTableName, record: Record<string, unknown>): Promise<void> {
  const id = record.id as string | undefined
  if (!id) return
  await db.syncBases.put({ id: baseKey(tableName, id), snapshot: record, at: new Date().toISOString() })
}

async function getBase(tableName: SyncTableName, id: string): Promise<Record<string, unknown> | null> {
  const row = await db.syncBases.get(baseKey(tableName, id))
  return row?.snapshot ?? null
}

async function clearBase(tableName: SyncTableName, id: string): Promise<void> {
  await db.syncBases.delete(baseKey(tableName, id))
}

// ── SyncEngine ────────────────────────────────────────────────────────────────

class SyncEngine {
  private _running = false
  /** Correlation id for one fullSync() cycle — ties together every log line
   *  (push/pull/tombstone/health-report) from the same cycle in the console,
   *  without threading an id through every private method's signature. */
  private _syncId = ''

  /** Push all pending records, then pull all remote changes. */
  async fullSync(): Promise<void> {
    if (this._running) return
    if (!navigator.onLine) {
      useSyncStore.getState().setStatus('offline')
      return
    }
    // Cross-tab mutex: two tabs syncing at once fight over supabase-js's shared
    // auth Web-Lock ("Lock broken … 'steal'"), aborting each other's pushes so
    // nothing ever lands. Only one tab syncs at a time; the other simply skips
    // (its data is the same IndexedDB anyway). Browsers without navigator.locks
    // (older Safari, some in-app WebViews) get the same ifAvailable semantics
    // via a localStorage-backed fallback instead of racing unprotected.
    const locks = (navigator as Navigator & { locks?: LockManager }).locks
    const lockManager = locks ?? webLocksFallback
    await lockManager.request('agrimanagerx-sync', { ifAvailable: true }, async (lock) => {
      if (!lock) return // another tab holds the sync lock
      await this._fullSyncInner()
    })
  }

  /**
   * Self-heal this user's trapped state, then sync. Mirrors the sign-in heal
   * (auth-store `bootstrapAndSync`) so the manual "Sync Now" / "Retry" buttons
   * can clear 42501-quarantined units — a phantom local org, or a production unit
   * whose infrastructure never reached the server — WITHOUT requiring a full
   * re-login. Without this, those buttons just re-push the same rejected row and
   * re-quarantine it, so the one action a user reaches for on seeing a sync error
   * could never actually fix it.
   *
   * All heal routines are gated and idempotent: `reconcilePhantomOrg` no-ops
   * unless the server reports a different org id, `recoverRlsBlockedChain`
   * no-ops unless a chain-table 42501 is quarantined locally, and
   * `recoverQuotaBlockedLocation` no-ops unless a `farmLocations` P0001 is
   * quarantined locally. Failures are swallowed so a heal hiccup never blocks
   * the sync that follows.
   */
  async healAndSync(userId: string): Promise<void> {
    await reconcilePhantomOrg(userId).catch(() => {})
    await recoverRlsBlockedChain(userId).catch(() => {})
    await recoverQuotaBlockedLocation(userId).catch(() => {})
    await this.fullSync()
  }

  private async _fullSyncInner(): Promise<void> {
    if (this._running) return
    this._running = true
    this._syncId = newRequestId()
    console.log(`[SyncEngine:${this._syncId}] starting sync cycle`)
    useSyncStore.getState().setStatus('syncing')

    try {
      // P3 (G3): pull BEFORE push. A device folds in peers' concurrent edits (3-way
      // merge) first, so its subsequent push carries the merged result instead of a
      // full-row upsert clobbering fields another device just changed.
      const pullFailed = await this.pullChanges()
      const pushFailed = await this.pushChanges()
      const now = new Date()
      useSyncStore.getState().setLastSyncTime(now)
      await db.syncMeta.put({ tableName: '__lastSync__', lastSyncedAt: now.toISOString() })
      await this._reportHealth(now)
      // A per-table push/pull failure (e.g. an RLS-blocked row, or a hard query
      // error) still surfaces as an error, but the rest synced. Transient network
      // errors are handled inside _withRetry (retry/background-sync) and are NOT
      // counted here — so a flaky mobile connection no longer turns the whole
      // dashboard red when everything that could sync already did.
      useSyncStore.getState().setStatus(pushFailed.length + pullFailed.length > 0 ? 'error' : 'idle')
    } catch (err) {
      console.error(`[SyncEngine:${this._syncId}] fullSync error:`, err)
      useSyncStore.getState().addError({
        id: crypto.randomUUID(),
        message: errText(err),
        timestamp: new Date(),
      })
      useSyncStore.getState().setStatus('error')
    } finally {
      this._running = false
    }
  }

  /**
   * Push all tables with pending records to Supabase.
   * A single table's failure (e.g. a row blocked by RLS that can only be created
   * by a server-side RPC, like an un-bootstrapped owner profile) must NOT abort
   * the rest of the push — otherwise one stuck row silently blocks ALL of the
   * user's data from reaching the server. Failures are collected and returned.
   */
  async pushChanges(): Promise<string[]> {
    const failedTables: string[] = []
    // Unstick rows previously quarantined for an orphaned optional FK, so they
    // get a fresh attempt (with the dangling link nulled) this push.
    await this._repairQuarantinedOrphanFks()
    for (const tableName of SYNC_ORDER) {
      try {
        await this._withRetry(() => this._pushTable(tableName))
      } catch (err) {
        console.error(`[SyncEngine:${this._syncId}] push failed for ${tableName}:`, err)
        failedTables.push(tableName)
        useSyncStore.getState().addError({
          id: crypto.randomUUID(),
          message: `Could not sync ${tableName}: ${errText(err)}`,
          timestamp: new Date(),
        })
      }
    }
    // Propagate deletions AFTER row upserts: a created-then-deleted record was
    // already hard-deleted locally (so its create never pushed), and pushing
    // tombstones last means a row always lands before it can be soft-deleted.
    await this._pushTombstones()
    await this._refreshPendingCount()
    return failedTables
  }

  /**
   * Push queued tombstones (P1 / G1): soft-delete each deleted row on the server
   * (`deleted_at = now()`), which bumps `server_updated_at` so peers pull and apply
   * the delete. A tombstone whose row the server doesn't have (0 rows updated — it
   * never synced, or is already gone) is just dropped. Transient errors leave the
   * tombstone pending to retry next sync; a permanent error is logged and dropped so
   * one bad deletion can't jam the queue. Idempotent — re-setting deleted_at is a no-op.
   */
  private async _pushTombstones(): Promise<void> {
    let tombstones: Tombstone[]
    try {
      tombstones = await db.tombstones.where('syncStatus').equals('pending').toArray()
    } catch {
      return
    }
    for (const t of tombstones) {
      const supabaseTable = TABLE_SUPABASE_NAME[t.tableName as SyncTableName]
      if (!supabaseTable) { await db.tombstones.delete(t.id); continue }
      try {
        const { error } = await supabase
          .from(supabaseTable)
          .update({ deleted_at: t.deletedAt }, { count: 'exact' })
          .eq('id', t.recordId)
        if (error) {
          if (isNetworkError(error) || isAuthError(error)) continue // retry next sync
          console.warn(`[SyncEngine:${this._syncId}] tombstone ${t.id} permanently failed: ${errText(error)}`)
          await db.tombstones.delete(t.id)
          continue
        }
        // Success (row soft-deleted) OR 0 rows (server never had it) → done.
        await db.tombstones.delete(t.id)
      } catch (err) {
        if (isNetworkError(err) || isAuthError(err)) continue
        console.warn(`[SyncEngine:${this._syncId}] tombstone ${t.id} error: ${errText(err)}`)
        await db.tombstones.delete(t.id)
      }
    }
  }

  /**
   * Pull remote changes for all tables from Supabase.
   * Like pushChanges, a single table's pull must not abort the rest. _withRetry
   * handles transient network/auth errors (retry / background-sync) without
   * throwing, so a flaky mobile connection doesn't flip the dashboard to error;
   * only a hard per-table error is collected and surfaced.
   */
  async pullChanges(): Promise<string[]> {
    const failedTables: string[] = []
    for (const tableName of SYNC_ORDER) {
      try {
        await this._withRetry(() => this._pullTable(tableName))
      } catch (err) {
        console.error(`[SyncEngine:${this._syncId}] pull failed for ${tableName}:`, err)
        failedTables.push(tableName)
        useSyncStore.getState().addError({
          id: crypto.randomUUID(),
          message: `Could not sync ${tableName}: ${errText(err)}`,
          timestamp: new Date(),
        })
      }
    }
    await this._refreshPendingCount()
    return failedTables
  }

  // ── Private ──────────────────────────────────────────────────────────────────

  private async _pushTable(tableName: SyncTableName): Promise<void> {
    // Get pending records
    const table = getDbTable(tableName)
    let pendingRecords: Record<string, unknown>[]

    if (INDEXED_SYNC_STATUS_TABLES.has(tableName)) {
      pendingRecords = await table.where('syncStatus').equals('pending').toArray()
    } else {
      const all = await table.toArray()
      pendingRecords = all.filter(
        (r: Record<string, unknown>) => r.syncStatus === 'pending',
      )
    }

    if (pendingRecords.length === 0) return

    // RC-6: defer any child whose required parent isn't confirmed on the server
    // yet. Parents push earlier in SYNC_ORDER, so by now a landed parent is local
    // `synced`; if it isn't (failed/quarantined/missing), pushing the child would
    // just 42501. Leave it pending — it retries next run once the parent lands.
    const parentRel = PARENT_FK_MAP[tableName]
    if (parentRel) {
      const parentTable = getDbTable(parentRel.table)
      const kept: Record<string, unknown>[] = []
      for (const rec of pendingRecords) {
        const parentId = rec[parentRel.fk]
        if (parentId == null) { kept.push(rec); continue } // optional/absent FK — not our gate
        const parent = await parentTable.get(String(parentId))
        if (parent && parent.syncStatus === 'synced') kept.push(rec)
        // else: defer (stays pending, not quarantined)
      }
      pendingRecords = kept
      if (pendingRecords.length === 0) return
    }

    const supabaseTable = TABLE_SUPABASE_NAME[tableName]

    for (let i = 0; i < pendingRecords.length; i += PUSH_CHUNK_SIZE) {
      const chunk = pendingRecords.slice(i, i + PUSH_CHUNK_SIZE)
      const payload = chunk.map((r) => toSupabaseRecord(r))

      // count:'exact' verifies the server actually persisted the rows. An upsert
      // whose UPDATE arm is filtered out by RLS (id collision with another org's
      // row) affects 0 rows but returns NO error — without the count check such
      // records were wrongly marked "synced" while never existing server-side.
      const { error, count } = await supabase
        .from(supabaseTable)
        .upsert(payload, { onConflict: 'id', count: 'exact' })

      if (!error && (count == null || count >= chunk.length)) {
        await table.bulkPut(chunk.map((r) => ({ ...r, syncStatus: 'synced' as const })))
        await db.syncProblems.bulkDelete(chunk.map((r) => `${tableName}:${String(r.id)}`))
        // P3: pushed state is the new synced base for future 3-way merges.
        const at = new Date().toISOString()
        await db.syncBases.bulkPut(chunk.map((r) => ({ id: baseKey(tableName, String(r.id)), snapshot: r, at })))
        continue
      }

      if (!error) {
        // Some rows silently dropped — isolate per record (repair/re-mint there).
        await this._pushChunkIndividually(tableName, supabaseTable, chunk)
        continue
      }

      // Transient (network/auth): bubble up so _withRetry can retry /
      // register background sync. The chunk stays pending and is retried next
      // time (upsert is idempotent, so already-synced chunks are no-ops).
      if (isNetworkError(error) || isAuthError(error)) throw error

      // Permanent rejection (bad FK / RLS / constraint / schema). A chunk upsert
      // is all-or-nothing, so one bad record would otherwise block every other
      // pending record in this table — the classic "stuck red forever". Retry
      // each record alone to isolate the offender: the good ones sync, the bad
      // one is quarantined and surfaced on /sync instead of jamming everything.
      await this._pushChunkIndividually(tableName, supabaseTable, chunk)
    }
  }

  /** Push each record in a chunk on its own, quarantining permanent failures. */
  private async _pushChunkIndividually(
    tableName: SyncTableName,
    supabaseTable: string,
    chunk: Record<string, unknown>[],
  ): Promise<void> {
    const table = getDbTable(tableName)
    for (const record of chunk) {
      const { error, count } = await supabase
        .from(supabaseTable)
        .upsert(toSupabaseRecord(record), { onConflict: 'id', count: 'exact' })

      if (!error && (count == null || count > 0)) {
        await table.put({ ...record, syncStatus: 'synced' })
        await db.syncProblems.delete(`${tableName}:${String(record.id)}`)
        await setBase(tableName, record)
        continue
      }
      if (error && (isNetworkError(error) || isAuthError(error))) throw error

      const silentDrop = !error // upsert "succeeded" but persisted 0 rows

      // Orphaned optional FK (e.g. an inventory transaction pointing at a
      // production unit that never reached the server): null the dangling link
      // and retry once before giving up, so the row syncs instead of jamming.
      const repaired = error ? this._repairOrphanFk(tableName, record, error) : null
      if (repaired) {
        const { error: retryError, count: retryCount } = await supabase
          .from(supabaseTable)
          .upsert(toSupabaseRecord(repaired), { onConflict: 'id', count: 'exact' })
        if (!retryError && (retryCount == null || retryCount > 0)) {
          await table.put({ ...repaired, syncStatus: 'synced' })
          await db.syncProblems.delete(`${tableName}:${String(record.id)}`)
          await setBase(tableName, repaired)
          continue
        }
      }

      // Id collision: the record's id already exists on the server under a row
      // this user can't see/update (phantom-org leftovers). The upsert then
      // either 42501s on its UPDATE arm or no-ops (0 rows). Retry under a FRESH
      // id and re-key local children so the whole chain stays consistent. Same
      // remedy for a legacy non-UUID id (22P02) — the column will never accept it.
      const errCode = error?.code ?? ''
      if (silentDrop || errCode === RLS_VIOLATION_CODE || isOwnIdMalformed(record, error)) {
        if (await this._remintAndRetry(tableName, supabaseTable, record)) continue
      }

      if (silentDrop) {
        await this._quarantine(tableName, record, {
          message: 'Server did not persist this record (its id appears to belong to another account). Re-minting a new id also failed — retry later.',
          code: 'SILENT_DROP',
        })
        continue
      }

      await this._quarantine(tableName, record, error)
    }
  }

  /**
   * If a permanent push error is an orphaned, nullable optional FK (23503),
   * return a copy of the record with that FK nulled so it can sync. Returns null
   * when the error isn't a repairable FK violation.
   */
  private _repairOrphanFk(
    tableName: SyncTableName,
    record: Record<string, unknown>,
    error: unknown,
  ): Record<string, unknown> | null {
    const code =
      error && typeof error === 'object' ? String((error as Record<string, unknown>).code ?? '') : ''
    if (code !== FK_VIOLATION_CODE) return null
    const repairs = OPTIONAL_FK_REPAIRS[tableName]
    if (!repairs) return null
    const text = errText(error).toLowerCase()
    const match = repairs.find((r) => text.includes(r.constraint))
    if (!match || record[match.field] == null) return null
    return { ...record, [match.field]: undefined }
  }

  /**
   * Retry a permanently-rejected record under a FRESH client-minted id.
   *
   * Why this is safe and correct: ids are client-generated UUIDs with no business
   * meaning. When a record's id collides with a server row owned by another
   * account (phantom-org leftovers), the upsert can never succeed under that id —
   * 42501 on the UPDATE arm, or a silent 0-row no-op. A fresh id turns it into a
   * clean INSERT, which the RLS WITH CHECK evaluates on its own merits. Local
   * children are re-keyed to the new id and re-queued; since children come after
   * parents in SYNC_ORDER, they push right after in the same run.
   */
  private async _remintAndRetry(
    tableName: SyncTableName,
    supabaseTable: string,
    record: Record<string, unknown>,
  ): Promise<boolean> {
    if (REMINT_EXCLUDED.has(tableName)) return false
    const oldId = String(record.id)
    const newId = crypto.randomUUID()
    const fresh = { ...record, id: newId, updatedAt: new Date().toISOString() }

    const { error, count } = await supabase
      .from(supabaseTable)
      .upsert(toSupabaseRecord(fresh), { onConflict: 'id', count: 'exact' })
    if (error || count === 0) return false

    const table = getDbTable(tableName)
    await table.put({ ...fresh, syncStatus: 'synced' })
    await table.delete(oldId)
    await db.syncProblems.delete(`${tableName}:${oldId}`)
    await setBase(tableName, fresh)
    await clearBase(tableName, oldId)

    // Re-key local children to the new parent id and re-queue them.
    for (const [childTable, fkField] of CHILD_FK_MAP[tableName] ?? []) {
      const child = getDbTable(childTable)
      if (!child) continue
      const rows = await child.toArray()
      for (const row of rows) {
        if (row[fkField] === oldId) {
          await child.put({ ...row, [fkField]: newId, syncStatus: 'pending', updatedAt: new Date().toISOString() })
        }
      }
    }
    console.warn(`[SyncEngine:${this._syncId}] re-minted ${tableName}:${oldId} → ${newId} (id collision)`)
    return true
  }

  /**
   * Re-queue rows quarantined for an orphaned optional FK, after nulling that
   * link. Clears "stuck" inventory transactions that reference a production unit
   * the server never received (FK 23503). Runs before each push.
   */
  private async _repairQuarantinedOrphanFks(): Promise<void> {
    let problems: SyncProblem[]
    try {
      problems = await db.syncProblems.toArray()
    } catch {
      return
    }
    for (const p of problems) {
      // RLS-rejected / silently-dropped / legacy-non-UUID-id rows: re-queue so
      // this push's re-mint path can retry them under a fresh id.
      const isMalformedOwnIdProblem =
        p.code === INVALID_UUID_CODE && (p.reason ?? '').includes(`"${p.recordId}"`)
      if (p.code === RLS_VIOLATION_CODE || p.code === 'SILENT_DROP' || isMalformedOwnIdProblem) {
        const t = getDbTable(p.tableName as SyncTableName)
        if (!t || REMINT_EXCLUDED.has(p.tableName as SyncTableName)) continue
        const rec = await t.get(p.recordId)
        if (!rec) { await db.syncProblems.delete(p.id); continue }
        await t.put({ ...rec, syncStatus: 'pending' })
        await db.syncProblems.delete(p.id)
        continue
      }
      if (p.code !== FK_VIOLATION_CODE) continue
      const repairs = OPTIONAL_FK_REPAIRS[p.tableName as SyncTableName]
      if (!repairs) continue
      const text = (p.reason ?? '').toLowerCase()
      const match = repairs.find((r) => text.includes(r.constraint))
      if (!match) continue
      const table = getDbTable(p.tableName as SyncTableName)
      const rec = await table.get(p.recordId)
      if (!rec) {
        await db.syncProblems.delete(p.id)
        continue
      }
      await table.put({ ...rec, [match.field]: undefined, syncStatus: 'pending' })
      await db.syncProblems.delete(p.id)
    }
  }

  /** Mark a record as permanently failed and log it for the user to resolve. */
  private async _quarantine(
    tableName: SyncTableName,
    record: Record<string, unknown>,
    error: unknown,
  ): Promise<void> {
    const table = getDbTable(tableName)
    const recordId = String(record.id)
    await table.put({ ...record, syncStatus: 'error' })
    const code =
      error && typeof error === 'object' ? String((error as Record<string, unknown>).code ?? '') : ''
    await db.syncProblems.put({
      id: `${tableName}:${recordId}`,
      tableName,
      recordId,
      reason: errText(error),
      code: code || undefined,
      label: describeRecord(record),
      at: new Date().toISOString(),
    })
    console.warn(`[SyncEngine:${this._syncId}] quarantined ${tableName}:${recordId} — ${errText(error)}`)
  }

  /** Re-queue a quarantined record for the next sync. */
  async retryProblem(tableName: SyncTableName, recordId: string): Promise<void> {
    const table = getDbTable(tableName)
    const rec = await table.get(recordId)
    if (rec) await table.put({ ...rec, syncStatus: 'pending' })
    await db.syncProblems.delete(`${tableName}:${recordId}`)
    await this._refreshPendingCount()
  }

  /** Permanently delete a quarantined record that can't be fixed. */
  async removeProblem(tableName: SyncTableName, recordId: string): Promise<void> {
    await (db as unknown as Record<string, { delete(id: string): Promise<void> }>)[tableName].delete(recordId)
    await db.syncProblems.delete(`${tableName}:${recordId}`)
    await this._refreshPendingCount()
  }

  private async _pullTable(tableName: SyncTableName): Promise<void> {
    // P2 (G2): cursor on the server-authoritative `server_updated_at`. A table
    // added in a later migration might lack that column, which 400s with 42703
    // ("column … does not exist") and would otherwise stop the table syncing
    // entirely. Fall back to `updated_at` (the pre-P2 cursor) for that table so it
    // keeps syncing — degrading gracefully instead of breaking on a schema gap.
    try {
      await this._pullTableWithCursor(tableName, 'server_updated_at', 'serverUpdatedAt', `pullsrv_${tableName}`)
    } catch (err) {
      if (!isUndefinedColumn(err)) throw err
      console.warn(`[SyncEngine:${this._syncId}] ${tableName} has no server_updated_at — falling back to updated_at cursor`)
      await this._pullTableWithCursor(tableName, 'updated_at', 'updatedAt', `pull_${tableName}`)
    }
  }

  private async _pullTableWithCursor(
    tableName: SyncTableName,
    cursorColumn: string,
    cursorField: string,
    metaKey: string,
  ): Promise<void> {
    const table = getDbTable(tableName)
    const supabaseTable = TABLE_SUPABASE_NAME[tableName]

    const meta = await db.syncMeta.get(metaKey)
    const since = meta?.lastSyncedAt ?? '1970-01-01T00:00:00.000Z'

    let offset = 0
    let maxCursor = since
    let totalFetched = 0

    while (true) {
      // RC-9: `.gte` (not `.gt`) so rows sharing the exact cursor timestamp are
      // never skipped at a page/sync boundary; the secondary `.order('id')` gives
      // a stable total order so offset paging can't drop or duplicate ties. Rows
      // re-fetched at the boundary are idempotent (dedup by id on write below).
      const { data, error } = await supabase
        .from(supabaseTable)
        .select('*')
        .gte(cursorColumn, since)
        .order(cursorColumn, { ascending: true })
        .order('id', { ascending: true })
        .range(offset, offset + PULL_PAGE_SIZE - 1)

      if (error) throw error
      if (!data || data.length === 0) break

      totalFetched += data.length

      for (const rawRecord of data) {
        const record = fromSupabaseRecord(rawRecord as Record<string, unknown>) as Record<string, unknown>
        const id = record.id as string

        // Advance the cursor by whichever server column we're paging on.
        const ts = record[cursorField] as string | undefined
        if (ts && ts > maxCursor) maxCursor = ts

        // P1 (G1): a server-side soft delete (`deleted_at` set) propagates here —
        // remove the row locally and clear any local tombstone so a deletion made on
        // another device never lingers as a zombie. Delete wins over a local edit.
        if (record.deletedAt != null) {
          await table.delete(id)
          await db.tombstones.delete(`${tableName}:${id}`)
          await clearBase(tableName, id)
          continue
        }

        const existing = await table.get(id)
        if (!existing) {
          await table.put({ ...record, syncStatus: 'synced' })
          await setBase(tableName, record)
        } else if (existing.syncStatus === 'synced') {
          await table.put({ ...record, syncStatus: 'synced' })
          await setBase(tableName, record)
        } else if (existing.syncStatus === 'pending' || existing.syncStatus === 'conflict') {
          // P3 (G3): 3-way merge against the last-synced base so concurrent edits to
          // DIFFERENT fields both survive. The server has advanced, so the new base
          // is `record` regardless of outcome.
          const base = await getBase(tableName, id)
          const { resolution, merged } = await conflictResolver.resolveConflict(tableName, existing, record, base)
          if (resolution === 'remote') {
            await table.put({ ...record, syncStatus: 'synced' })
          } else if (resolution === 'merged' && merged) {
            // Remote-only changes folded in; re-push the merge next (pull-then-push).
            await table.put({ ...merged, syncStatus: 'pending' })
          } else if (resolution === 'conflict_flagged' && merged) {
            await table.put({ ...merged, syncStatus: 'conflict' })
          }
          // 'local' → keep existing (local-only edits), do nothing
          await setBase(tableName, record)
        }
      }

      if (data.length < PULL_PAGE_SIZE) break
      offset += PULL_PAGE_SIZE
    }

    if (totalFetched > 0) {
      await db.syncMeta.put({ tableName: metaKey, lastSyncedAt: maxCursor })
    }
  }

  private async _withRetry(fn: () => Promise<void>): Promise<void> {
    if (!navigator.onLine) {
      await this._registerBackgroundSync()
      return
    }
    try {
      await fn()
    } catch (err: unknown) {
      // Attempt token refresh on 401
      if (isAuthError(err)) {
        const { error: refreshError } = await supabase.auth.refreshSession()
        if (refreshError) throw refreshError
        // Retry once
        await fn()
        return
      }
      // Transient: flaky network, or the Supabase auth Web-Lock stolen by another
      // tab mid-request (AbortError "Lock broken … 'steal'"). Retry once inline —
      // these usually clear immediately once the lock is released — then fall back
      // to a background sync so a transient blip never surfaces as a hard error.
      if (isNetworkError(err)) {
        try { await fn(); return } catch { /* still failing — defer */ }
        await this._registerBackgroundSync()
        return
      }
      throw err
    }
  }

  private async _registerBackgroundSync(): Promise<void> {
    if (!('serviceWorker' in navigator)) return
    try {
      const reg = await navigator.serviceWorker.ready
      // Background Sync API
      if ('sync' in reg) {
        await (reg as ServiceWorkerRegistration & { sync: { register(tag: string): Promise<void> } })
          .sync.register('push-pending-data')
      }
    } catch {
      // Background sync not supported — silently ignore
    }
  }

  /**
   * Report this user's sync health to the server (counts + last problem, no
   * record contents) so an admin can see who is stuck. Best-effort: a failure
   * here must never affect the sync itself.
   */
  private async _reportHealth(syncedAt: Date): Promise<void> {
    try {
      const { data } = await supabase.auth.getSession()
      const uid = data.session?.user?.id
      if (!uid) return
      const profile = await db.appUsers.get(uid)
      const problems = await db.syncProblems.orderBy('at').reverse().toArray()
      const last = problems[0]
      await supabase.from('sync_health').upsert(
        {
          user_id: uid,
          organization_id: profile?.organizationId ?? null,
          full_name: profile?.fullName ?? null,
          last_sync_at: syncedAt.toISOString(),
          pending_count: useSyncStore.getState().pendingCount,
          problem_count: problems.length,
          last_problem_reason: last?.reason ?? null,
          last_problem_table: last?.tableName ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      )
    } catch (err) {
      console.warn(`[SyncEngine:${this._syncId}] health report failed (non-fatal):`, err)
    }
  }

  private async _refreshPendingCount(): Promise<void> {
    let count = 0
    for (const tableName of SYNC_ORDER) {
      const table = getDbTable(tableName)
      if (INDEXED_SYNC_STATUS_TABLES.has(tableName)) {
        count += await table.where('syncStatus').equals('pending').count()
      } else {
        const all = await table.toArray()
        count += all.filter((r: Record<string, unknown>) => r.syncStatus === 'pending').length
      }
    }
    useSyncStore.getState().setPendingCount(count)
    useSyncStore.getState().setProblemCount(await db.syncProblems.count())
  }
}

// ── Error helpers ─────────────────────────────────────────────────────────────

/**
 * Human-readable text for any thrown value. Supabase/Postgrest errors are plain
 * objects (not Error instances), so String(err) yields a useless "[object
 * Object]" — extract message/code/details/hint instead so the sync error log and
 * the /sync page show the real reason (e.g. "infinite recursion detected…").
 */
function errText(err: unknown): string {
  if (err instanceof Error) return err.message
  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>
    const parts = [e.message, e.details, e.hint, e.code].filter(Boolean).map(String)
    if (parts.length) return parts.join(' · ')
    try { return JSON.stringify(e) } catch { return String(err) }
  }
  return String(err)
}

/** Best-effort human label for a record, for the "needs attention" list. */
function describeRecord(r: Record<string, unknown>): string | undefined {
  const name = r.name ?? r.batchName ?? r.tagId ?? r.title ?? r.commodity
  const date = r.date ?? r.startDate ?? r.orderDate
  const parts = [name, date].filter(Boolean).map(String)
  return parts.length ? parts.join(' · ') : undefined
}

function isAuthError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as Record<string, unknown>
  return e.status === 401 || e.code === 'PGRST301' || String(e.message ?? '').includes('JWT')
}

/**
 * Detect a transient network failure across browsers and SDK wrappers.
 * Must be robust to:
 *  - supabase-js surfacing network errors as plain objects (not TypeError
 *    instances), e.g. { message: 'TypeError: Failed to fetch' },
 *  - iOS Safari using "Load failed" instead of Chrome's "Failed to fetch",
 *  - Firefox's "NetworkError when attempting to fetch resource".
 * Matching the message string (not the error type) is what makes mobile sync
 * stop showing a false "Sync error" on a flaky connection.
 */
function isNetworkError(err: unknown): boolean {
  if (!err) return false
  const parts: string[] = []
  if (typeof err === 'string') parts.push(err)
  if (err instanceof Error) parts.push(err.message, err.name)
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>
    parts.push(String(e.message ?? ''), String(e.details ?? ''), String(e.name ?? ''))
  }
  return /failed to fetch|load failed|network\s*error|networkerror|fetch failed|network request failed|err_network|err_internet|err_connection|connection (refused|reset|closed)|timed? ?out|timeout|aborterror|was aborted|lock broken|'steal'/i
    .test(parts.join(' '))
}

/**
 * Postgres undefined_column (42703). Used to detect a table that lacks the
 * `server_updated_at` cursor column (a later-migration schema gap) so the pull can
 * fall back to `updated_at` instead of failing the whole table.
 */
function isUndefinedColumn(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false
  const e = err as Record<string, unknown>
  if (String(e.code ?? '') === '42703') return true
  return /does not exist/i.test(String(e.message ?? ''))
}

// ── Singleton ─────────────────────────────────────────────────────────────────

export const syncEngine = new SyncEngine()

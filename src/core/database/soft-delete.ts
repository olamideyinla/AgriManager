import { db } from './db'
import type { SyncTableName } from '../sync/table-config'
import { debouncedPush } from '../sync/sync-triggers'

type AnyTable = {
  get(id: string): Promise<Record<string, unknown> | undefined>
  delete(id: string): Promise<void>
}

const getTable = (name: string): AnyTable | undefined =>
  (db as unknown as Record<string, AnyTable>)[name]

/**
 * Delete a synced record AND propagate the deletion across devices (P1 / G1).
 *
 * The local delete stays **hard** — the row is gone from IndexedDB immediately, so
 * every read in the app is naturally correct with zero query-filtering changes. A
 * durable **tombstone** is queued in the same transaction; the next sync soft-deletes
 * the server row (`deleted_at = now()`), which bumps `server_updated_at`, so other
 * devices pull that change and hard-delete their local copy too. This is what stops a
 * deleted record from silently reappearing (invariant Rule 8).
 *
 * Safe for not-yet-synced rows: if the record never reached the server, the tombstone
 * push updates 0 rows and is simply dropped (see `_pushTombstones`). Idempotent.
 *
 * Use this for every USER-facing deletion of a synced entity instead of calling
 * `db.<table>.delete(id)` directly.
 */
export async function softDeleteRecord(tableName: SyncTableName, recordId: string): Promise<void> {
  const table = getTable(tableName)
  if (!table) return

  const existing = await table.get(recordId)
  if (!existing) return // already gone — nothing to delete or propagate

  const organizationId = existing.organizationId as string | undefined
  const deletedAt = new Date().toISOString()

  await db.transaction('rw', db.table(tableName), db.tombstones, db.syncBases, async () => {
    await table.delete(recordId)
    await db.tombstones.put({
      id: `${tableName}:${recordId}`,
      tableName,
      recordId,
      organizationId,
      deletedAt,
      syncStatus: 'pending',
    })
    await db.syncBases.delete(`${tableName}:${recordId}`)
  })

  // A hard delete fires no Dexie creating/updating hook, so trigger the sync here.
  debouncedPush()
}

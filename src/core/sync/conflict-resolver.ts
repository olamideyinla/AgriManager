import { db } from '../database/db'
import { v4 as uuidv4 } from 'uuid'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ConflictRecord {
  id: string
  tableName: string
  recordId: string
  fieldName: string
  localValue: unknown
  remoteValue: unknown
  localUpdatedAt: string
  remoteUpdatedAt: string
  resolved: boolean
  createdAt: string
}

export type Resolution = 'local' | 'remote' | 'merged' | 'conflict_flagged'

export interface ResolveResult {
  resolution: Resolution
  /** The record to write locally (present for 'merged' and 'conflict_flagged'). */
  merged?: Record<string, unknown>
}

const META_KEYS = new Set(['id', 'updatedAt', 'createdAt', 'syncStatus', 'serverUpdatedAt', 'deletedAt'])
const isPrim = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v)
const norm = (v: unknown) => (v == null ? null : v)

// ── Resolver ──────────────────────────────────────────────────────────────────

export const conflictResolver = {
  /**
   * Reconcile a local (pending/conflict) record with the server version.
   *
   * With a `base` (the last-synced snapshot, P3/G3) we do a **3-way field merge**:
   * a field changed only remotely is taken from remote, a field changed only
   * locally is kept, a field changed on BOTH to different values is a real conflict
   * (flagged for the user; local value kept meanwhile). This way two devices editing
   * DIFFERENT fields of the same record both keep their change instead of the newer
   * write silently clobbering the other.
   *
   * Without a base (legacy pending rows, or tables never yet synced) we fall back to
   * the previous behaviour: newer `updatedAt` wins wholesale; an exact-timestamp tie
   * with any differing primitive field is flagged.
   */
  async resolveConflict(
    tableName: string,
    localRecord: Record<string, unknown>,
    remoteRecord: Record<string, unknown>,
    base: Record<string, unknown> | null,
  ): Promise<ResolveResult> {
    if (!base) return this._timestampWins(tableName, localRecord, remoteRecord)

    const keys = new Set<string>([...Object.keys(localRecord), ...Object.keys(remoteRecord)])
    const merged: Record<string, unknown> = { ...localRecord }
    const conflictFields: string[] = []
    let tookFromRemote = false

    for (const key of keys) {
      if (META_KEYS.has(key)) continue
      const b = norm(base[key])
      const l = norm(localRecord[key])
      const r = norm(remoteRecord[key])
      if (!isPrim(l) || !isPrim(r)) continue // only merge primitives; keep local otherwise

      const localChanged = l !== b
      const remoteChanged = r !== b

      if (remoteChanged && !localChanged) {
        merged[key] = remoteRecord[key]
        tookFromRemote = true
      } else if (localChanged && remoteChanged && l !== r) {
        conflictFields.push(key) // genuine conflict — keep local value, flag for user
      }
      // (localChanged only) keep local; (neither / same change) keep local == correct
    }

    const localTs = (localRecord.updatedAt as string) ?? ''
    const remoteTs = (remoteRecord.updatedAt as string) ?? ''

    if (conflictFields.length > 0) {
      const now = new Date().toISOString()
      for (const field of conflictFields) {
        await db.conflicts.put({
          id: uuidv4(),
          tableName,
          recordId: localRecord.id as string,
          fieldName: field,
          localValue: localRecord[field],
          remoteValue: remoteRecord[field],
          localUpdatedAt: localTs,
          remoteUpdatedAt: remoteTs,
          resolved: false,
          createdAt: now,
        })
      }
      merged.updatedAt = now
      return { resolution: 'conflict_flagged', merged }
    }

    if (tookFromRemote) {
      // Merged in remote-only changes → must re-push the merge; bump ts so it's fresh.
      merged.updatedAt = remoteTs > localTs ? remoteTs : localTs
      return { resolution: 'merged', merged }
    }

    return { resolution: 'local' }
  },

  /** Legacy fallback (no base): newer updatedAt wins; exact-tie differing → flag. */
  async _timestampWins(
    tableName: string,
    localRecord: Record<string, unknown>,
    remoteRecord: Record<string, unknown>,
  ): Promise<ResolveResult> {
    const localTs = localRecord.updatedAt as string | undefined
    const remoteTs = remoteRecord.updatedAt as string | undefined

    if (!localTs || !remoteTs) return { resolution: 'remote' }
    if (localTs > remoteTs) return { resolution: 'local' }
    if (remoteTs > localTs) return { resolution: 'remote' }

    const conflictingFields = findDifferingFields(localRecord, remoteRecord)
    if (conflictingFields.length === 0) return { resolution: 'remote' }

    const now = new Date().toISOString()
    for (const field of conflictingFields) {
      await db.conflicts.put({
        id: uuidv4(),
        tableName,
        recordId: localRecord.id as string,
        fieldName: field,
        localValue: localRecord[field],
        remoteValue: remoteRecord[field],
        localUpdatedAt: localTs,
        remoteUpdatedAt: remoteTs,
        resolved: false,
        createdAt: now,
      })
    }
    return { resolution: 'conflict_flagged', merged: { ...remoteRecord } }
  },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function findDifferingFields(
  local: Record<string, unknown>,
  remote: Record<string, unknown>,
): string[] {
  const fields: string[] = []
  for (const key of Object.keys(remote)) {
    if (META_KEYS.has(key)) continue
    const r = norm(remote[key])
    const l = norm(local[key])
    if (!isPrim(r) || !isPrim(l)) continue
    if (r !== l) fields.push(key)
  }
  return fields
}

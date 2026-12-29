// 'error' = quarantined: the server permanently rejected this record (bad FK,
// RLS, constraint, schema). It is excluded from auto-push so one bad record can't
// jam the rest of the sync; the user resolves it (retry/remove) from /sync.
export type SyncStatus = 'pending' | 'synced' | 'conflict' | 'error'

export interface BaseEntity {
  id: string
  createdAt: string  // ISO 8601
  updatedAt: string  // ISO 8601
  syncStatus: SyncStatus
}

export function newId(): string {
  return crypto.randomUUID()
}

export function nowIso(): string {
  return new Date().toISOString()
}

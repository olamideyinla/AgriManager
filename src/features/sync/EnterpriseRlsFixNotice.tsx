import { AlertCircle, RotateCcw } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../core/database/db'
import { syncEngine } from '../../core/sync/sync-engine'
import type { SyncTableName } from '../../core/sync/table-config'

/**
 * Migration 048 (Dec 2026) fixed a server RLS bug that quarantined every
 * brand-new Flock/House record created before the fix shipped — those rows
 * are stuck in "Needs attention" with no way to tell the user it's no longer
 * their fault and a single Retry now works. Surface that plainly instead of
 * leaving them staring at the same stale error forever.
 */
export function EnterpriseRlsFixNotice() {
  const problems =
    useLiveQuery(
      () => db.syncProblems.filter((p) => p.tableName === 'enterpriseInstances' && p.code === '42501').toArray(),
      [],
    ) ?? []

  if (problems.length === 0) return null

  const retryAll = () => {
    Promise.all(problems.map((p) => syncEngine.retryProblem(p.tableName as SyncTableName, p.recordId)))
      .then(() => syncEngine.fullSync())
      .catch(console.error)
  }

  return (
    <div className="bg-blue-600 text-white px-4 py-2 flex items-center gap-2 text-sm font-medium">
      <AlertCircle size={16} className="shrink-0" />
      <span className="flex-1">
        We fixed a server bug that was blocking {problems.length === 1 ? 'a new record' : `${problems.length} new records`} from saving. Tap Retry to sync {problems.length === 1 ? 'it' : 'them'} now.
      </span>
      <button
        onClick={retryAll}
        className="flex items-center gap-1 px-2 py-1 bg-white/20 rounded-lg shrink-0"
      >
        <RotateCcw size={14} /> Retry
      </button>
    </div>
  )
}

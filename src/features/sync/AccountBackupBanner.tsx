import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CloudOff, RefreshCw } from 'lucide-react'
import { db } from '../../core/database/db'
import { useAuthStore } from '../../stores/auth-store'
import { ensureOrgBootstrapped } from '../../core/sync/org-bootstrap'
import { syncEngine } from '../../core/sync/sync-engine'

/**
 * An owner's organization + profile can only be created server-side by the
 * create_organization_for_owner RPC (migration 034). If that never ran (e.g. the
 * RPC wasn't deployed at sign-up, or the user signed up offline), the local
 * rows stay `pending` and nothing syncs — silently. This surfaces that state and
 * offers a one-tap retry, so "not backed up" is never invisible.
 */
export function AccountBackupBanner() {
  const userId = useAuthStore(s => s.appUser?.id)
  const role = useAuthStore(s => s.appUser?.role)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const needsBackup = useLiveQuery(async () => {
    if (!userId || role !== 'owner') return false
    const appUser = await db.appUsers.get(userId)
    if (!appUser) return false
    if (appUser.syncStatus === 'pending') return true
    if (appUser.organizationId) {
      const org = await db.organizations.get(appUser.organizationId)
      if (org?.syncStatus === 'pending') return true
    }
    return false
  }, [userId, role], false)

  if (!needsBackup) return null

  const retry = async () => {
    if (!userId) return
    setBusy(true)
    setFailed(false)
    try {
      await ensureOrgBootstrapped(userId)
      await syncEngine.fullSync()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-amber-500 text-white text-xs font-medium z-40 lg:ml-64">
      <CloudOff size={14} className="shrink-0" />
      <span className="flex-1 min-w-0">
        {failed
          ? "Still couldn't back up — check your connection and try again."
          : "Your account isn't backed up to the cloud yet. Your data is safe on this device but won't sync."}
      </span>
      <button
        onClick={() => void retry()}
        disabled={busy}
        className="flex items-center gap-1 bg-white/20 hover:bg-white/30 disabled:opacity-60 rounded-md px-2 py-0.5 transition-colors shrink-0"
      >
        <RefreshCw size={11} className={busy ? 'animate-spin' : ''} />
        {busy ? 'Backing up…' : 'Retry'}
      </button>
    </div>
  )
}

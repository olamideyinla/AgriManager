import { syncEngine } from './sync-engine'
import { db } from '../database/db'
import { SYNC_ORDER, type SyncTableName } from './table-config'

// ── Debounced push ────────────────────────────────────────────────────────────

let _pushTimer: ReturnType<typeof setTimeout> | null = null

/** Debounced sync — call after any DB write to schedule a sync in ~2 s.
 *  Routed through fullSync so it shares the cross-tab Web-Lock mutex (never
 *  fights a concurrent sync) and brings peer changes down at the same time. */
export function debouncedPush(): void {
  if (_pushTimer !== null) clearTimeout(_pushTimer)
  _pushTimer = setTimeout(() => {
    _pushTimer = null
    syncEngine.fullSync().catch(console.error)
  }, 2_000)
}

// ── Write → push wiring (RC-3) ──────────────────────────────────────────────────
// Previously NOTHING called debouncedPush, so a created/edited record only synced
// on an ambient trigger (startup / visibility / 5-min / reconnect) — and only
// while inside the app shell. We attach Dexie hooks to every synced table so any
// write that leaves a record `pending` schedules a sync, on ANY route. Guarded by
// syncStatus === 'pending' so the sync engine's own `synced` writes don't loop.

let _hooksAttached = false

export function attachWritePushHooks(): void {
  if (_hooksAttached) return
  _hooksAttached = true
  for (const tableName of SYNC_ORDER) {
    const table = (db as unknown as Record<SyncTableName, {
      hook(event: 'creating', cb: (primKey: unknown, obj: Record<string, unknown>) => void): void
      hook(event: 'updating', cb: (mods: Record<string, unknown>, primKey: unknown, obj: Record<string, unknown>) => void): void
    }>)[tableName]
    if (!table?.hook) continue
    table.hook('creating', (_pk, obj) => {
      if (obj?.syncStatus === 'pending') debouncedPush()
    })
    table.hook('updating', (mods) => {
      if (mods?.syncStatus === 'pending') debouncedPush()
    })
  }
}

/** Cancel any pending debounced push (call on sign-out). */
export function cancelDebouncedPush(): void {
  if (_pushTimer !== null) {
    clearTimeout(_pushTimer)
    _pushTimer = null
  }
}

// ── SW message listener ───────────────────────────────────────────────────────

function handleSwMessage(event: MessageEvent) {
  const type = (event.data as { type?: string } | null)?.type
  if (type === 'BG_SYNC_REQUESTED' || type === 'PERIODIC_SYNC_REQUESTED') {
    syncEngine.fullSync().catch(console.error)
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Set up all sync triggers.
 * Call from a React component with `useEffect`; return value is the cleanup fn.
 */
export function initSyncTriggers(): () => void {
  // Immediate sync on startup
  syncEngine.fullSync().catch(console.error)

  // Sync on network reconnect
  const onOnline = () => syncEngine.fullSync().catch(console.error)
  window.addEventListener('online', onOnline)

  // Sync when tab becomes visible
  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      syncEngine.fullSync().catch(console.error)
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  // Periodic sync every 5 min (only when visible)
  const intervalId = setInterval(() => {
    if (document.visibilityState === 'visible') {
      syncEngine.fullSync().catch(console.error)
    }
  }, 5 * 60 * 1_000)

  // Listen for background sync messages from the service worker
  const swListener = handleSwMessage
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', swListener)
  }

  return () => {
    window.removeEventListener('online', onOnline)
    document.removeEventListener('visibilitychange', onVisibility)
    clearInterval(intervalId)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', swListener)
    }
  }
}

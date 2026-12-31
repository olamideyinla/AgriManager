/**
 * Fallback for `navigator.locks` on browsers that don't support the Web
 * Locks API (older Safari, some in-app WebViews). Mirrors just the one
 * shape sync-engine.ts actually uses — `request(name, { ifAvailable: true },
 * callback)` — as a non-blocking try-acquire: if another tab holds a fresh
 * lock, `callback` is called with `null` and does nothing, exactly like the
 * real API. No queueing/waiting, because `ifAvailable: true` never needed it.
 *
 * Backed by localStorage (synchronous, shared across same-origin tabs) with
 * a two-phase acquire (write, wait a tick, re-check we still hold it) so two
 * tabs racing to acquire at the same instant don't both think they won — and
 * a staleness window so a crashed/closed tab that never released never blocks
 * sync forever.
 */

const PREFIX = 'agrimanagerx-lock:'
const STALE_MS = 30_000
const CONFIRM_DELAY_MS = 30
const TAB_ID = `${Date.now()}-${Math.random().toString(36).slice(2)}`

interface LockEntry {
  holder: string
  acquiredAt: number
}

function readLock(key: string): LockEntry | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as LockEntry
  } catch {
    return null
  }
}

function isHeldByOther(entry: LockEntry | null): boolean {
  return !!entry && entry.holder !== TAB_ID && Date.now() - entry.acquiredAt < STALE_MS
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export const webLocksFallback = {
  async request(
    name: string,
    _opts: { ifAvailable: true },
    callback: (lock: { name: string } | null) => Promise<void>,
  ): Promise<void> {
    const key = PREFIX + name
    if (isHeldByOther(readLock(key))) {
      await callback(null)
      return
    }

    localStorage.setItem(key, JSON.stringify({ holder: TAB_ID, acquiredAt: Date.now() } satisfies LockEntry))
    await sleep(CONFIRM_DELAY_MS)

    // Another tab may have raced us and written after our check — whoever's
    // entry is in localStorage now is the one that actually holds the lock.
    if (readLock(key)?.holder !== TAB_ID) {
      await callback(null)
      return
    }

    try {
      await callback({ name })
    } finally {
      if (readLock(key)?.holder === TAB_ID) {
        localStorage.removeItem(key)
      }
    }
  },
}

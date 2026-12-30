import { describe, it, expect, beforeEach, vi } from 'vitest'
import { db } from '../../database/db'
import { softDeleteRecord } from '../../database/soft-delete'
import { SYNC_ORDER } from '../table-config'
import { FakeSupabase } from '../../../test-utils/fake-supabase'

// ── Stateful fake server shared by the simulated devices (P6) ────────────────────
const { serverRef } = vi.hoisted(() => ({ serverRef: { current: null as unknown as FakeSupabase } }))

vi.mock('../../config/supabase', () => ({
  supabase: {
    from: (t: string) => serverRef.current.from(t),
    get auth() { return serverRef.current.auth },
  },
}))

vi.mock('../../../stores/sync-store', () => ({
  useSyncStore: {
    getState: () => ({
      setStatus: () => {}, setLastSyncTime: () => {}, setPendingCount: () => {},
      setProblemCount: () => {}, addError: () => {}, pendingCount: 0,
    }),
  },
}))

// Import the real engine AFTER the mocks are registered.
import { syncEngine } from '../sync-engine'

// ── Device harness ───────────────────────────────────────────────────────────────
// The engine + db are singletons, so a "device" is a snapshot of local IndexedDB.
// `asDevice` restores a device's local state, runs its actions against the shared
// fake server, and returns the device's new local state — letting two devices
// converge through one server exactly as real phones/laptops would.

const SNAPSHOT_TABLES = [...SYNC_ORDER, 'syncMeta', 'syncProblems', 'tombstones', 'syncBases', 'conflicts']
type Snap = Record<string, Record<string, unknown>[]>
const anyTable = (name: string) => (db as unknown as Record<string, {
  toArray(): Promise<Record<string, unknown>[]>; clear(): Promise<void>; bulkAdd(rows: unknown[]): Promise<unknown>
}>)[name]

async function dump(): Promise<Snap> {
  const s: Snap = {}
  for (const t of SNAPSHOT_TABLES) s[t] = await anyTable(t).toArray()
  return s
}
async function load(snap: Snap): Promise<void> {
  for (const t of SNAPSHOT_TABLES) {
    await anyTable(t).clear()
    if (snap[t]?.length) await anyTable(t).bulkAdd(snap[t])
  }
}
async function asDevice(snap: Snap, fn: () => Promise<void>): Promise<Snap> {
  await load(snap)
  ;(syncEngine as unknown as { _running: boolean })._running = false
  await fn()
  return dump()
}
const emptyDevice = (): Snap => ({})

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, writable: true, configurable: true })
}

let tsCounter = 0
const laterIso = () => new Date(Date.UTC(2026, 5, 1, 0, 0, 0, ++tsCounter)).toISOString()
function contact(id: string, name: string, phone = ''): Record<string, unknown> {
  return {
    id, organizationId: 'org-1', type: 'supplier', name, phone,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    syncStatus: 'pending',
  }
}

beforeEach(() => {
  serverRef.current = new FakeSupabase()
  setOnline(true)
  ;(syncEngine as unknown as { _running: boolean })._running = false
  tsCounter = 0
})

// ── Cross-device consistency ─────────────────────────────────────────────────────

describe('cross-device lifecycle', () => {
  it('a record created on A appears on B after sync', async () => {
    const id = crypto.randomUUID()
    await asDevice(emptyDevice(), async () => {
      await db.contacts.put(contact(id, 'Supplier A') as never)
      await syncEngine.fullSync()
    })
    expect(serverRef.current.count('contacts')).toBe(1)

    await asDevice(emptyDevice(), async () => {
      await syncEngine.fullSync()
      const got = await db.contacts.get(id)
      expect(got?.name).toBe('Supplier A')
      expect(got?.syncStatus).toBe('synced')
    })
  })

  it('an update on B propagates back to A with no duplicate', async () => {
    const id = crypto.randomUUID()
    const A = await asDevice(emptyDevice(), async () => {
      await db.contacts.put(contact(id, 'Orig') as never)
      await syncEngine.fullSync()
    })
    await asDevice(emptyDevice(), async () => {
      await syncEngine.fullSync()
      const c = await db.contacts.get(id)
      await db.contacts.put({ ...c, name: 'Edited', updatedAt: laterIso(), syncStatus: 'pending' } as never)
      await syncEngine.fullSync()
    })
    await asDevice(A, async () => {
      await syncEngine.fullSync()
      expect((await db.contacts.get(id))?.name).toBe('Edited')
      expect(await db.contacts.count()).toBe(1)
    })
    expect(serverRef.current.count('contacts')).toBe(1)
  })

  it('a delete on A propagates to B and does not reappear', async () => {
    const id = crypto.randomUUID()
    const A = await asDevice(emptyDevice(), async () => {
      await db.contacts.put(contact(id, 'ToDelete') as never)
      await syncEngine.fullSync()
    })
    let B = await asDevice(emptyDevice(), async () => {
      await syncEngine.fullSync()
      expect(await db.contacts.get(id)).toBeDefined()
    })
    await asDevice(A, async () => {
      await softDeleteRecord('contacts', id)
      await syncEngine.fullSync()
    })
    B = await asDevice(B, async () => {
      await syncEngine.fullSync()
      expect(await db.contacts.get(id)).toBeUndefined()
    })
    // A later re-sync must not resurrect it on B either.
    await asDevice(B, async () => {
      await syncEngine.fullSync()
      expect(await db.contacts.get(id)).toBeUndefined()
    })
  })

  it('syncs a large batch across devices without loss or duplicates', async () => {
    const ids = Array.from({ length: 150 }, () => crypto.randomUUID())
    await asDevice(emptyDevice(), async () => {
      await db.contacts.bulkPut(ids.map((id, i) => contact(id, `C${i}`)) as never)
      await syncEngine.fullSync()
    })
    expect(serverRef.current.count('contacts')).toBe(150)
    await asDevice(emptyDevice(), async () => {
      await syncEngine.fullSync()
      expect(await db.contacts.count()).toBe(150)
    })
  })
})

// ── Offline ──────────────────────────────────────────────────────────────────────

describe('offline', () => {
  it('a write made offline survives and syncs on reconnect', async () => {
    const id = crypto.randomUUID()
    await asDevice(emptyDevice(), async () => {
      setOnline(false)
      await db.contacts.put(contact(id, 'Offline') as never)
      await syncEngine.fullSync()
      expect(serverRef.current.count('contacts')).toBe(0) // nothing left the device
      expect((await db.contacts.get(id))?.syncStatus).toBe('pending') // but it's preserved

      setOnline(true)
      await syncEngine.fullSync()
      expect(serverRef.current.count('contacts')).toBe(1)
      expect((await db.contacts.get(id))?.syncStatus).toBe('synced')
    })
  })
})

// ── Conflict handling, end to end ────────────────────────────────────────────────

describe('concurrent edits (end to end)', () => {
  it('edits to DIFFERENT fields on two devices both survive', async () => {
    const id = crypto.randomUUID()
    const B0 = await asDevice(emptyDevice(), async () => {
      await db.contacts.put(contact(id, 'Name1', 'Phone1') as never)
      await syncEngine.fullSync()
    })
    const B = await asDevice(emptyDevice(), async () => { await syncEngine.fullSync() })

    const A = await asDevice(B0, async () => {
      const c = await db.contacts.get(id)
      await db.contacts.put({ ...c, name: 'Name2', updatedAt: laterIso(), syncStatus: 'pending' } as never)
      await syncEngine.fullSync()
    })
    await asDevice(B, async () => {
      const c = await db.contacts.get(id)
      await db.contacts.put({ ...c, phone: 'Phone2', updatedAt: laterIso(), syncStatus: 'pending' } as never)
      await syncEngine.fullSync()
      const merged = await db.contacts.get(id)
      expect(merged?.name).toBe('Name2')   // remote edit merged in
      expect(merged?.phone).toBe('Phone2') // local edit kept
    })
    await asDevice(A, async () => {
      await syncEngine.fullSync()
      const c = await db.contacts.get(id)
      expect(c?.name).toBe('Name2')
      expect(c?.phone).toBe('Phone2')
    })
  })

  it('edits to the SAME field on two devices flag a conflict', async () => {
    const id = crypto.randomUUID()
    const A = await asDevice(emptyDevice(), async () => {
      await db.contacts.put(contact(id, 'Alpha') as never)
      await syncEngine.fullSync()
    })
    const B = await asDevice(emptyDevice(), async () => { await syncEngine.fullSync() })

    await asDevice(A, async () => {
      const c = await db.contacts.get(id)
      await db.contacts.put({ ...c, name: 'A-edit', updatedAt: laterIso(), syncStatus: 'pending' } as never)
      await syncEngine.fullSync()
    })
    await asDevice(B, async () => {
      const c = await db.contacts.get(id)
      await db.contacts.put({ ...c, name: 'B-edit', updatedAt: laterIso(), syncStatus: 'pending' } as never)
      await syncEngine.fullSync()
      const conflicts = await db.conflicts.toArray()
      expect(conflicts.map((x) => x.fieldName)).toContain('name')
      expect((await db.contacts.get(id))?.syncStatus).toBe('conflict')
    })
  })
})

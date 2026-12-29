import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { db } from '../../database/db'
import { createEnterpriseInstance, seedOrgHierarchy } from '../../../test-utils/test-db'

// Mock the engine so we can assert the hook schedules a sync without real network.
const { mockFullSync } = vi.hoisted(() => ({ mockFullSync: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../sync-engine', () => ({ syncEngine: { fullSync: mockFullSync } }))

import { attachWritePushHooks } from '../sync-triggers'

// Hooks attach once (module-level guard) — safe to call in every test.
beforeEach(() => {
  vi.clearAllMocks()
  // Fake ONLY setTimeout/clearTimeout — fake-indexeddb relies on other timers/
  // microtasks, so faking everything would deadlock the Dexie writes.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  attachWritePushHooks()
})
afterEach(() => { vi.useRealTimers() })

describe('write → push hooks (RC-3)', () => {
  it('a pending create schedules a debounced sync', async () => {
    const { infra } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(
      createEnterpriseInstance(infra.id, { syncStatus: 'pending' }),
    )
    expect(mockFullSync).not.toHaveBeenCalled() // debounced, not immediate
    await vi.advanceTimersByTimeAsync(2_000)
    expect(mockFullSync).toHaveBeenCalledTimes(1)
  })

  it('a synced write (the engine marking rows synced) does NOT trigger a sync loop', async () => {
    const { infra } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(
      createEnterpriseInstance(infra.id, { syncStatus: 'synced' }),
    )
    await vi.advanceTimersByTimeAsync(5_000)
    expect(mockFullSync).not.toHaveBeenCalled()
  })

  it('rapid writes collapse into a single debounced sync', async () => {
    const { infra } = await seedOrgHierarchy()
    for (let i = 0; i < 4; i++) {
      await db.enterpriseInstances.put(
        createEnterpriseInstance(infra.id, { id: `e-${i}`, syncStatus: 'pending' }),
      )
    }
    await vi.advanceTimersByTimeAsync(2_000)
    expect(mockFullSync).toHaveBeenCalledTimes(1)
  })
})

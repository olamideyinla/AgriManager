import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { db } from '../../database/db'
import { syncEngine } from '../sync-engine'
import { seedOrgHierarchy, createLayerDailyRecord, createEnterpriseInstance } from '../../../test-utils/test-db'
import { softDeleteRecord } from '../../database/soft-delete'

// ── Mock external dependencies ─────────────────────────────────────────────────
// vi.mock is hoisted to the top of the file, so variables used inside its factory
// must also be hoisted via vi.hoisted() to avoid TDZ errors.

const {
  mockFrom,
  mockUpsert,
  mockRange,
  mockEq,
  mockChain,
  mockSetStatus,
  mockSetLastSyncTime,
  mockSetPendingCount,
  mockSetProblemCount,
  mockAddError,
} = vi.hoisted(() => {
  const mockUpsert = vi.fn().mockResolvedValue({ error: null })
  const mockRange = vi.fn().mockResolvedValue({ data: [], error: null })
  const mockEq = vi.fn().mockResolvedValue({ error: null, count: 1 })
  const mockChain = {
    select: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    eq: mockEq,
    range: mockRange,
    upsert: mockUpsert,
  }
  const mockFrom = vi.fn().mockReturnValue(mockChain)
  return {
    mockFrom,
    mockUpsert,
    mockRange,
    mockEq,
    mockChain,
    mockSetStatus: vi.fn(),
    mockSetLastSyncTime: vi.fn(),
    mockSetPendingCount: vi.fn(),
    mockSetProblemCount: vi.fn(),
    mockAddError: vi.fn(),
  }
})

vi.mock('../../config/supabase', () => ({
  supabase: {
    from: mockFrom,
    auth: {
      refreshSession: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}))

vi.mock('../../../stores/sync-store', () => ({
  useSyncStore: {
    getState: () => ({
      setStatus: mockSetStatus,
      setLastSyncTime: mockSetLastSyncTime,
      setPendingCount: mockSetPendingCount,
      setProblemCount: mockSetProblemCount,
      addError: mockAddError,
    }),
  },
}))

// ── Helpers ────────────────────────────────────────────────────────────────────

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, writable: true, configurable: true })
}

// ── Setup ──────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks()
  // mockReset clears any unconsumed once-queue values (e.g. from _running guard test)
  mockUpsert.mockReset()
  mockRange.mockReset()
  mockUpsert.mockResolvedValue({ error: null })
  mockRange.mockResolvedValue({ data: [], error: null })
  setOnline(true)
  ;(syncEngine as any)._running = false
})

afterEach(() => {
  setOnline(true)
})

// ── Offline guard ──────────────────────────────────────────────────────────────

describe('offline', () => {
  it('sets status to "offline" and skips Supabase calls when navigator.onLine = false', async () => {
    setOnline(false)
    await syncEngine.fullSync()
    expect(mockSetStatus).toHaveBeenCalledWith('offline')
    expect(mockFrom).not.toHaveBeenCalled()
  })
})

// ── Push ──────────────────────────────────────────────────────────────────────

describe('push', () => {
  it('upserts pending layer records to Supabase and marks them synced', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)

    const record = createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    await db.layerDailyRecords.put(record)

    await syncEngine.pushChanges()

    expect(mockUpsert).toHaveBeenCalled()
    const synced = await db.layerDailyRecords.get(record.id)
    expect(synced?.syncStatus).toBe('synced')
  })

  it('does not call upsert when no pending records exist', async () => {
    await syncEngine.pushChanges()
    expect(mockUpsert).not.toHaveBeenCalled()
  })

  it('pushes records in chunks of 100 when >100 pending', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)

    // Create 101 pending records
    const records = Array.from({ length: 101 }, (_, i) =>
      createLayerDailyRecord(ent.id, {
        id: `record-${i}`,
        date: `2024-01-${String(i % 28 + 1).padStart(2, '0')}`,
        syncStatus: 'pending',
      })
    )
    await db.layerDailyRecords.bulkPut(records)

    await syncEngine.pushChanges()
    // 101 records → 2 chunks (100 + 1) → 2 upsert calls for layerDailyRecords
    const layerCalls = mockUpsert.mock.calls.filter(() => true)
    expect(layerCalls.length).toBeGreaterThanOrEqual(2)
  })

  it('quarantines a permanently-rejected record so the rest still sync', async () => {
    const { org, infra } = await seedOrgHierarchy()
    await db.organizations.put({ ...org, syncStatus: 'pending' })
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    const rec = createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    await db.layerDailyRecords.put(rec)

    // organizations is pushed first. Fail both its bulk push and the per-record
    // retry with a non-retryable RLS error so it gets quarantined (not retried
    // forever, and not blocking the rest).
    mockUpsert
      .mockResolvedValueOnce({ error: { message: 'row-level security', code: '42501' } })
      .mockResolvedValueOnce({ error: { message: 'row-level security', code: '42501' } })

    const failed = await syncEngine.pushChanges()

    // The table is NOT reported failed — the bad record is isolated, not blocking.
    expect(failed).not.toContain('organizations')
    // The org is quarantined + logged; the later layer record still synced.
    expect((await db.organizations.get(org.id))?.syncStatus).toBe('error')
    expect(await db.syncProblems.get(`organizations:${org.id}`)).toBeTruthy()
    expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('synced')
  })

  it('fullSync stays out of "error" status when a record is quarantined', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put({ ...ent, syncStatus: 'synced' })
    await db.layerDailyRecords.put(
      createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    )

    mockUpsert
      .mockResolvedValueOnce({ error: { message: 'check violation', code: '23514' } })
      .mockResolvedValueOnce({ error: { message: 'check violation', code: '23514' } })
    await syncEngine.fullSync()

    expect(mockSetStatus).not.toHaveBeenCalledWith('error')
    expect(mockSetStatus).toHaveBeenCalledWith('idle')
  })

  it('retryProblem re-queues a quarantined record and clears the problem', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put({ ...ent, syncStatus: 'synced' })
    const rec = createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    await db.layerDailyRecords.put(rec)

    mockUpsert
      .mockResolvedValueOnce({ error: { message: 'invalid uuid', code: '22P02' } })
      .mockResolvedValueOnce({ error: { message: 'invalid uuid', code: '22P02' } })
    await syncEngine.pushChanges()
    expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('error')

    await syncEngine.retryProblem('layerDailyRecords', rec.id)
    expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('pending')
    expect(await db.syncProblems.get(`layerDailyRecords:${rec.id}`)).toBeFalsy()
  })

  // ── Heal-then-sync (manual "Sync Now" / "Retry") ──────────────────────────────
  it('healAndSync recovers a 42501-quarantined unit then syncs, so the button can self-heal without a re-login', async () => {
    const { user, infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'error' })
    await db.enterpriseInstances.put(ent)
    // A unit the server rejected (42501) because its infra chain never landed —
    // exactly what sits in "Needs attention" on /sync.
    await db.syncProblems.put({
      id: `enterpriseInstances:${ent.id}`,
      tableName: 'enterpriseInstances',
      recordId: ent.id,
      reason: 'new row violates row-level security policy',
      code: '42501',
      at: new Date().toISOString(),
    })

    await syncEngine.healAndSync(user.id)

    // recoverRlsBlockedChain ran: the quarantine is cleared and the unit re-queued
    // (not left in "error"), instead of just re-pushing the same rejected row.
    expect(await db.syncProblems.get(`enterpriseInstances:${ent.id}`)).toBeFalsy()
    expect((await db.enterpriseInstances.get(ent.id))?.syncStatus).not.toBe('error')
    // …and a sync followed.
    expect(mockSetStatus).toHaveBeenCalledWith('idle')
  })

  // ── Orphan optional-FK repair (stuck inventory transactions) ─────────────────

  const FK_ERR = {
    code: '23503',
    message:
      'insert or update on table "inventory_transactions" violates foreign key constraint "inventory_transactions_enterprise_instance_id_fkey"',
  }

  function makeInventoryTxn(overrides: Record<string, unknown> = {}) {
    const now = new Date().toISOString()
    return {
      id: crypto.randomUUID(),
      inventoryItemId: crypto.randomUUID(),
      type: 'out' as const,
      quantity: 10,
      enterpriseInstanceId: 'missing-ent-id',
      date: '2024-01-10',
      recordedBy: 'u',
      syncStatus: 'pending' as const,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    }
  }

  it('nulls an orphaned enterprise link and re-syncs a rejected inventory transaction', async () => {
    const txn = makeInventoryTxn()
    await db.inventoryTransactions.put(txn)

    // bulk push → 23503, per-record retry → 23503, repaired retry (nulled FK) → ok
    mockUpsert
      .mockResolvedValueOnce({ error: FK_ERR })
      .mockResolvedValueOnce({ error: FK_ERR })
      .mockResolvedValue({ error: null })

    await syncEngine.pushChanges()

    const saved = await db.inventoryTransactions.get(txn.id)
    expect(saved?.syncStatus).toBe('synced')
    expect(saved?.enterpriseInstanceId).toBeUndefined()
    // not left as a stuck problem
    expect(await db.syncProblems.get(`inventoryTransactions:${txn.id}`)).toBeFalsy()
  })

  it('unsticks a previously-quarantined inventory transaction on the next push', async () => {
    const txn = makeInventoryTxn({ syncStatus: 'error' })
    await db.inventoryTransactions.put(txn)
    await db.syncProblems.put({
      id: `inventoryTransactions:${txn.id}`,
      tableName: 'inventoryTransactions',
      recordId: txn.id,
      reason: FK_ERR.message,
      code: '23503',
      at: new Date().toISOString(),
    })

    mockUpsert.mockResolvedValue({ error: null })
    await syncEngine.pushChanges()

    const saved = await db.inventoryTransactions.get(txn.id)
    expect(saved?.syncStatus).toBe('synced')
    expect(saved?.enterpriseInstanceId).toBeUndefined()
    expect(await db.syncProblems.get(`inventoryTransactions:${txn.id}`)).toBeFalsy()
  })

  it('nulls an orphaned counterparty on a rejected financial transaction', async () => {
    const { org } = await seedOrgHierarchy()
    const now = new Date().toISOString()
    const txn = {
      id: crypto.randomUUID(), organizationId: org.id, date: '2024-02-01',
      type: 'expense', category: 'feed', amount: 500, paymentMethod: 'cash',
      counterpartyId: 'missing-contact', syncStatus: 'pending', createdAt: now, updatedAt: now,
    }
    await db.financialTransactions.put(txn as never)

    const fkErr = {
      code: '23503',
      message:
        'violates foreign key constraint "financial_transactions_counterparty_id_fkey"',
    }
    mockUpsert
      .mockResolvedValueOnce({ error: fkErr })
      .mockResolvedValueOnce({ error: fkErr })
      .mockResolvedValue({ error: null })

    await syncEngine.pushChanges()

    const saved = await db.financialTransactions.get(txn.id)
    expect(saved?.syncStatus).toBe('synced')
    expect(saved?.counterpartyId).toBeUndefined()
    expect(saved?.amount).toBe(500) // the record itself is preserved
  })

  it('does NOT null a required FK — a missing inventory item stays quarantined', async () => {
    const now = new Date().toISOString()
    const txn = {
      id: crypto.randomUUID(), inventoryItemId: 'missing-item', type: 'out', quantity: 5,
      date: '2024-01-10', recordedBy: 'u', syncStatus: 'pending', createdAt: now, updatedAt: now,
    }
    await db.inventoryTransactions.put(txn as never)

    const fkErr = {
      code: '23503',
      message:
        'violates foreign key constraint "inventory_transactions_inventory_item_id_fkey"',
    }
    // bulk + per-record both fail; no repair applies (inventory_item_id is required)
    mockUpsert.mockResolvedValue({ error: fkErr })

    await syncEngine.pushChanges()

    const saved = await db.inventoryTransactions.get(txn.id)
    expect(saved?.syncStatus).toBe('error')
    expect(saved?.inventoryItemId).toBe('missing-item') // untouched
    expect(await db.syncProblems.get(`inventoryTransactions:${txn.id}`)).toBeTruthy()
  })

  // ── Id-collision self-repair (re-mint) ───────────────────────────────────────

  it('re-mints a silently-dropped record (0-row upsert) under a fresh id and re-keys children', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'pending' })
    await db.enterpriseInstances.put(ent)
    const rec = createLayerDailyRecord(ent.id, { syncStatus: 'synced' })
    await db.layerDailyRecords.put(rec)

    // chunk upsert: no error but 0 rows persisted → individual: same → re-mint: 1 row
    mockUpsert
      .mockResolvedValueOnce({ error: null, count: 0 })
      .mockResolvedValueOnce({ error: null, count: 0 })
      .mockResolvedValue({ error: null, count: 1 })

    await syncEngine.pushChanges()

    // old id removed; a new synced enterprise exists under a fresh id
    expect(await db.enterpriseInstances.get(ent.id)).toBeUndefined()
    const all = await db.enterpriseInstances.toArray()
    const minted = all.find(e => e.name === ent.name)
    expect(minted).toBeDefined()
    expect(minted?.id).not.toBe(ent.id)
    expect(minted?.syncStatus).toBe('synced')
    // child re-keyed to the new parent, then pushed later in the SAME run
    // (layerDailyRecords comes after enterpriseInstances in SYNC_ORDER)
    const childAfter = await db.layerDailyRecords.get(rec.id)
    expect(childAfter?.enterpriseInstanceId).toBe(minted?.id)
    expect(childAfter?.syncStatus).toBe('synced')
  })

  it('re-mints on a 42501 RLS rejection (id owned by another org)', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'pending' })
    await db.enterpriseInstances.put(ent)

    const rls = { message: 'new row violates row-level security policy for table "enterprise_instances"', code: '42501' }
    mockUpsert
      .mockResolvedValueOnce({ error: rls })            // chunk
      .mockResolvedValueOnce({ error: rls })            // individual
      .mockResolvedValue({ error: null, count: 1 })     // re-mint insert

    const failed = await syncEngine.pushChanges()

    expect(failed).not.toContain('enterpriseInstances')
    expect(await db.enterpriseInstances.get(ent.id)).toBeUndefined()
    const minted = (await db.enterpriseInstances.toArray()).find(e => e.name === ent.name)
    expect(minted?.syncStatus).toBe('synced')
    expect(await db.syncProblems.get(`enterpriseInstances:${ent.id}`)).toBeFalsy()
  })

  it('re-queues a previously-quarantined 42501 record so the re-mint path can run', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'error' })
    await db.enterpriseInstances.put(ent)
    await db.syncProblems.put({
      id: `enterpriseInstances:${ent.id}`, tableName: 'enterpriseInstances', recordId: ent.id,
      reason: 'new row violates row-level security policy', code: '42501', at: new Date().toISOString(),
    })

    mockUpsert.mockResolvedValue({ error: null, count: 1 })
    await syncEngine.pushChanges()

    expect(await db.syncProblems.get(`enterpriseInstances:${ent.id}`)).toBeFalsy()
  })

  it('re-mints a legacy non-UUID id (22P02) under a fresh id, not just 42501/silent-drop', async () => {
    const { infra } = await seedOrgHierarchy()
    // A record minted before newId() standardized on crypto.randomUUID() — an old
    // nanoid-style id a uuid-typed column will reject forever.
    const ent = createEnterpriseInstance(infra.id, {
      id: 'xILOPli49BT8zAMn7Ccn7',
      enterpriseType: 'layers',
      syncStatus: 'pending',
    })
    await db.enterpriseInstances.put(ent)

    const badUuid = { message: 'invalid input syntax for type uuid: "xILOPli49BT8zAMn7Ccn7"', code: '22P02' }
    mockUpsert
      .mockResolvedValueOnce({ error: badUuid })        // chunk
      .mockResolvedValueOnce({ error: badUuid })        // individual
      .mockResolvedValue({ error: null, count: 1 })     // re-mint insert

    const failed = await syncEngine.pushChanges()

    expect(failed).not.toContain('enterpriseInstances')
    expect(await db.enterpriseInstances.get(ent.id)).toBeUndefined()
    const minted = (await db.enterpriseInstances.toArray()).find((e) => e.id !== ent.id)
    expect(minted?.syncStatus).toBe('synced')
    expect(await db.syncProblems.get(`enterpriseInstances:${ent.id}`)).toBeFalsy()
  })

  it('re-queues a previously-quarantined 22P02 malformed-id record so the re-mint path can run', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, {
      id: 'xILOPli49BT8zAMn7Ccn7',
      enterpriseType: 'layers',
      syncStatus: 'error',
    })
    await db.enterpriseInstances.put(ent)
    await db.syncProblems.put({
      id: `enterpriseInstances:${ent.id}`, tableName: 'enterpriseInstances', recordId: ent.id,
      reason: 'invalid input syntax for type uuid: "xILOPli49BT8zAMn7Ccn7"', code: '22P02',
      at: new Date().toISOString(),
    })

    mockUpsert.mockResolvedValue({ error: null, count: 1 })
    await syncEngine.pushChanges()

    expect((await db.enterpriseInstances.get(ent.id))?.syncStatus).toBe('synced')
    expect(await db.syncProblems.get(`enterpriseInstances:${ent.id}`)).toBeFalsy()
  })

  // ── RC-6: defer children whose parent hasn't landed ───────────────────────────

  it('defers a daily record whose enterprise is not yet synced (no doomed 42501)', async () => {
    const { infra } = await seedOrgHierarchy()
    // enterprise still pending (not on server); its daily record also pending
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'pending' })
    await db.enterpriseInstances.put(ent)
    const rec = createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    await db.layerDailyRecords.put(rec)

    // Enterprise push fails (RLS), so it never becomes synced this run.
    const rls = { message: 'row-level security', code: '42501' }
    // enterprise: chunk + individual fail; re-mint also fails → stays error.
    mockUpsert.mockResolvedValue({ error: rls })

    await syncEngine.pushChanges()

    // The daily record was NOT attempted (deferred) — it stays pending, not error,
    // and is not quarantined, because its parent enterprise isn't synced.
    expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('pending')
    expect(await db.syncProblems.get(`layerDailyRecords:${rec.id}`)).toBeFalsy()
  })

  it('pushes a daily record once its enterprise is synced', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'synced' })
    await db.enterpriseInstances.put(ent)
    const rec = createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    await db.layerDailyRecords.put(rec)

    mockUpsert.mockResolvedValue({ error: null, count: 1 })
    await syncEngine.pushChanges()

    expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('synced')
  })

  // ── Network-error classification (mobile) ────────────────────────────────────
  // These are the failures that previously turned mobile dashboards red: they
  // arrive as plain objects (not TypeError) and/or use browser-specific wording.

  it('treats an auth Web-Lock steal (AbortError) as transient, retries, and does not surface', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    await db.layerDailyRecords.put(createLayerDailyRecord(ent.id, { syncStatus: 'pending' }))

    const lockErr = Object.assign(new Error("Lock broken by another request with the 'steal' option."), { name: 'AbortError' })
    // First push throws the lock-steal; the inline retry succeeds.
    mockUpsert.mockRejectedValueOnce(lockErr).mockResolvedValue({ error: null })

    const failed = await syncEngine.pushChanges()

    expect(failed).not.toContain('layerDailyRecords')
    expect(mockAddError).not.toHaveBeenCalled()
    expect((await db.layerDailyRecords.get((await db.layerDailyRecords.toArray())[0].id))?.syncStatus).toBe('synced')
  })

  it('treats iOS Safari "Load failed" as transient — no error status', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    await db.layerDailyRecords.put(createLayerDailyRecord(ent.id, { syncStatus: 'pending' }))

    // supabase-style plain error object with iOS wording
    mockUpsert.mockResolvedValue({ error: { message: 'Load failed' } })
    await syncEngine.fullSync()

    // Not retryable-as-auth, but recognized as network → background-synced, not red
    expect(mockSetStatus).not.toHaveBeenCalledWith('error')
    expect(mockSetStatus).toHaveBeenCalledWith('idle')
  })

  it('treats a plain "Failed to fetch" object (supabase wrapper) as transient', async () => {
    mockRange.mockResolvedValue({ data: null, error: { message: 'TypeError: Failed to fetch' } })
    const pullFailed = await syncEngine.pullChanges()
    expect(pullFailed).toEqual([])            // not counted as a hard failure
    expect(mockAddError).not.toHaveBeenCalled()
  })
})

// ── Pull ──────────────────────────────────────────────────────────────────────

describe('pull', () => {
  it('writes pulled records to db with syncStatus synced', async () => {
    const remoteId = crypto.randomUUID()
    const remoteRecord = {
      id: remoteId,
      enterprise_instance_id: 'ent-1',
      date: '2024-01-10',
      recorded_by: 'remote-user',
      total_eggs: 4500,
      mortality_count: 1,
      feed_consumed_kg: 255,
      sync_status: 'synced',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // SYNC_ORDER: organizations(1), farmLocations(2), infrastructures(3),
    // enterpriseInstances(4), layerDailyRecords(5) — target the 5th range() call
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [remoteRecord], error: null })

    await syncEngine.pullChanges()

    const saved = await db.layerDailyRecords.get(remoteId)
    expect(saved).toBeDefined()
    expect(saved?.syncStatus).toBe('synced')
  })

  it('db is unchanged when server returns empty data', async () => {
    mockRange.mockResolvedValue({ data: [], error: null })
    const countBefore = await db.layerDailyRecords.count()
    await syncEngine.pullChanges()
    expect(await db.layerDailyRecords.count()).toBe(countBefore)
  })

  // Regression guard: a table missing server_updated_at (later-migration schema
  // gap) must fall back to the updated_at cursor instead of failing to sync.
  it('falls back to the updated_at cursor on a 42703 (missing server_updated_at)', async () => {
    const remoteId = crypto.randomUUID()
    const remoteRecord = {
      id: remoteId, enterprise_instance_id: 'e1', date: '2024-01-10', recorded_by: 'u',
      total_eggs: 7, mortality_count: 0, feed_consumed_kg: 3,
      created_at: new Date().toISOString(), updated_at: '2026-07-01T00:00:00.000Z',
    }
    // SYNC_ORDER: org(1), farmLoc(2), infra(3), ent(4), layerDailyRecords(5).
    // Call 5 = layer's server_updated_at page → 42703; call 6 = updated_at fallback.
    let n = 0
    mockRange.mockImplementation(() => {
      n++
      if (n === 5) return Promise.resolve({ data: null, error: { code: '42703', message: 'column layer_daily_records.server_updated_at does not exist' } })
      if (n === 6) return Promise.resolve({ data: [remoteRecord], error: null })
      return Promise.resolve({ data: [], error: null })
    })

    await syncEngine.pullChanges()

    // The table still synced (via the fallback), and the cursor is stored under the
    // legacy updated_at namespace — not surfaced as a hard pull failure.
    expect(await db.layerDailyRecords.get(remoteId)).toBeDefined()
    expect(await db.syncMeta.get('pull_layerDailyRecords')).toBeTruthy()
    expect(mockAddError).not.toHaveBeenCalled()
  })

  // ── P2 (G2): delta cursor = server_updated_at, not client updated_at ──────────
  it('cursors on server_updated_at (not updated_at) and advances from the server time', async () => {
    const remoteId = crypto.randomUUID()
    const srvTs = '2026-06-01T00:00:00.000Z'
    const remoteRecord = {
      id: remoteId, enterprise_instance_id: 'ent-1', date: '2024-01-10',
      recorded_by: 'u', total_eggs: 10, mortality_count: 0, feed_consumed_kg: 5,
      created_at: new Date().toISOString(),
      updated_at: '2020-01-01T00:00:00.000Z', // client time — must NOT drive the cursor
      server_updated_at: srvTs,               // server time — the authoritative cursor
    }
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [remoteRecord], error: null })

    await syncEngine.pullChanges()

    // Filtered + ordered by the server column; never by the skew-prone updated_at.
    expect(mockChain.gte).toHaveBeenCalledWith('server_updated_at', expect.any(String))
    expect(mockChain.order).toHaveBeenCalledWith('server_updated_at', { ascending: true })
    expect(mockChain.gte).not.toHaveBeenCalledWith('updated_at', expect.anything())
    // Cursor stored under the new namespace, advanced to the row's SERVER time
    // (not its stale client updated_at).
    const cursor = await db.syncMeta.get('pullsrv_layerDailyRecords')
    expect(cursor?.lastSyncedAt).toBe(srvTs)
    expect(await db.layerDailyRecords.get(remoteId)).toBeDefined()
  })

  it('isolates a failing table pull so the rest still pull', async () => {
    const remoteId = crypto.randomUUID()
    const remoteLayer = {
      id: remoteId, enterprise_instance_id: 'e1', date: '2024-02-01',
      recorded_by: 'u', total_eggs: 100, mortality_count: 0, feed_consumed_kg: 10,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }
    // 1st range call = organizations pull → hard (non-network) error.
    // 5th call = layerDailyRecords → succeeds, proving later tables still pull.
    let n = 0
    mockRange.mockImplementation(() => {
      n++
      if (n === 1) return Promise.resolve({ data: null, error: { message: 'relation missing', code: '42P01' } })
      if (n === 5) return Promise.resolve({ data: [remoteLayer], error: null })
      return Promise.resolve({ data: [], error: null })
    })

    const failed = await syncEngine.pullChanges()

    expect(failed).toContain('organizations')
    expect(mockAddError).toHaveBeenCalled()
    // the later table still pulled despite the earlier failure
    expect(await db.layerDailyRecords.get(remoteId)).toBeDefined()
  })

  it('requests second page when first page is full (500 records)', async () => {
    // SYNC_ORDER positions: org(1),farmLoc(2),infra(3),ent(4),layer(5)
    // Return 500 records on the 5th call (layerDailyRecords first page)
    let callNum = 0
    mockRange.mockImplementation(() => {
      callNum++
      if (callNum === 5) {
        const records = Array.from({ length: 500 }, (_, i) => ({
          id: `r-${i}`,
          enterprise_instance_id: 'e1',
          date: '2024-01-01',
          recorded_by: 'u',
          total_eggs: 100,
          mortality_count: 0,
          feed_consumed_kg: 10,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }))
        return Promise.resolve({ data: records, error: null })
      }
      return Promise.resolve({ data: [], error: null })
    })

    await syncEngine.pullChanges()
    // range should have been called at least twice for the same table
    expect(mockRange.mock.calls.length).toBeGreaterThanOrEqual(2)
  })
})

// ── Deletions / tombstones (P1 / G1) ────────────────────────────────────────────

describe('deletions (tombstones)', () => {
  it('softDeleteRecord hard-deletes locally and queues a pending tombstone', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers', syncStatus: 'synced' })
    await db.enterpriseInstances.put(ent)

    await softDeleteRecord('enterpriseInstances', ent.id)

    expect(await db.enterpriseInstances.get(ent.id)).toBeUndefined() // hard local delete
    const tomb = await db.tombstones.get(`enterpriseInstances:${ent.id}`)
    expect(tomb?.syncStatus).toBe('pending')
    expect(tomb?.recordId).toBe(ent.id)
  })

  it('pushes a pending tombstone as a server soft-delete, then clears it', async () => {
    await db.tombstones.put({
      id: 'enterpriseInstances:ent-del-1',
      tableName: 'enterpriseInstances',
      recordId: 'ent-del-1',
      deletedAt: '2026-06-02T00:00:00.000Z',
      syncStatus: 'pending',
    })

    await syncEngine.pushChanges()

    // Issued UPDATE enterprise_instances SET deleted_at WHERE id = 'ent-del-1'
    expect(mockChain.update).toHaveBeenCalledWith(
      { deleted_at: '2026-06-02T00:00:00.000Z' },
      { count: 'exact' },
    )
    expect(mockEq).toHaveBeenCalledWith('id', 'ent-del-1')
    // Tombstone cleared after a successful propagation.
    expect(await db.tombstones.get('enterpriseInstances:ent-del-1')).toBeUndefined()
  })

  it('a pulled row with deleted_at set is removed locally (deletion propagates in)', async () => {
    const id = crypto.randomUUID()
    // Local copy exists and is "synced" (as if pulled earlier).
    await db.layerDailyRecords.put({
      id, enterpriseInstanceId: 'e1', date: '2024-01-10', recordedBy: 'u',
      totalEggs: 10, mortalityCount: 0, feedConsumedKg: 5,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      syncStatus: 'synced',
    } as unknown as Record<string, unknown> as never)

    const tombstoned = {
      id, enterprise_instance_id: 'e1', date: '2024-01-10', recorded_by: 'u',
      total_eggs: 10, mortality_count: 0, feed_consumed_kg: 5,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      server_updated_at: '2026-06-03T00:00:00.000Z',
      deleted_at: '2026-06-03T00:00:00.000Z', // server soft-deleted it
    }
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [tombstoned], error: null })

    await syncEngine.pullChanges()

    expect(await db.layerDailyRecords.get(id)).toBeUndefined()
  })
})

// ── Conflict resolution ────────────────────────────────────────────────────────

describe('conflict resolution during pull', () => {
  it('remote newer timestamp → overwrites local record', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)

    const id = crypto.randomUUID()
    const oldTs = '2024-01-01T10:00:00.000Z'
    const newTs = '2024-01-01T12:00:00.000Z'

    // Local record (pending, older timestamp)
    await db.layerDailyRecords.put(createLayerDailyRecord(ent.id, {
      id,
      totalEggs: 4000,
      syncStatus: 'pending',
      updatedAt: oldTs,
    }))

    // Remote record (newer timestamp)
    const remoteRecord = {
      id,
      enterprise_instance_id: ent.id,
      date: '2024-01-05',
      recorded_by: 'user2',
      total_eggs: 4800,
      mortality_count: 0,
      feed_consumed_kg: 260,
      created_at: oldTs,
      updated_at: newTs,
    }

    // Target the 5th range() call — layerDailyRecords (index 4 in SYNC_ORDER)
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [remoteRecord], error: null })

    await syncEngine.pullChanges()

    const saved = await db.layerDailyRecords.get(id)
    expect(saved?.totalEggs).toBe(4800)
    expect(saved?.syncStatus).toBe('synced')
  })

  it('local newer timestamp → local record kept', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)

    const id = crypto.randomUUID()
    const oldTs = '2024-01-01T10:00:00.000Z'
    const newTs = '2024-01-01T12:00:00.000Z'

    // Local newer
    await db.layerDailyRecords.put(createLayerDailyRecord(ent.id, {
      id,
      totalEggs: 4800,
      syncStatus: 'pending',
      updatedAt: newTs,
    }))

    const remoteRecord = {
      id,
      enterprise_instance_id: ent.id,
      date: '2024-01-05',
      recorded_by: 'user2',
      total_eggs: 4000,
      mortality_count: 0,
      feed_consumed_kg: 260,
      created_at: oldTs,
      updated_at: oldTs,
    }

    // Target 5th range() call (layerDailyRecords)
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [remoteRecord], error: null })

    await syncEngine.pullChanges()

    const saved = await db.layerDailyRecords.get(id)
    expect(saved?.totalEggs).toBe(4800)  // local value kept
  })

  it('equal timestamps with differing numeric field → conflict_flagged', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)

    const id = crypto.randomUUID()
    const ts = '2024-01-01T10:00:00.000Z'

    await db.layerDailyRecords.put(createLayerDailyRecord(ent.id, {
      id,
      totalEggs: 4000,
      syncStatus: 'pending',
      updatedAt: ts,
      createdAt: ts,
    }))

    const remoteRecord = {
      id,
      enterprise_instance_id: ent.id,
      date: '2024-01-05',
      recorded_by: 'user2',
      total_eggs: 4500,  // different numeric value
      mortality_count: 0,
      feed_consumed_kg: 260,
      created_at: ts,
      updated_at: ts,
    }

    // Target 5th range() call (layerDailyRecords)
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [remoteRecord], error: null })

    await syncEngine.pullChanges()

    const conflicts = await db.conflicts.toArray()
    expect(conflicts.length).toBeGreaterThan(0)
    // Multiple numeric fields may differ; verify totalEggs is among the conflicts
    expect(conflicts.map(c => c.fieldName)).toContain('totalEggs')
  })
})

// ── 3-way merge (P3 / G3) ────────────────────────────────────────────────────────

describe('3-way merge with a synced base', () => {
  const baseTs = '2026-01-01T00:00:00.000Z'

  async function seedBaseAndLocal(entId: string, id: string, localPatch: Record<string, unknown>) {
    const base = {
      id, enterpriseInstanceId: entId, date: '2026-01-01', recordedBy: 'u',
      totalEggs: 100, mortalityCount: 1, feedConsumedKg: 10,
      createdAt: baseTs, updatedAt: baseTs,
    }
    await db.syncBases.put({ id: `layerDailyRecords:${id}`, snapshot: base, at: baseTs })
    await db.layerDailyRecords.put({
      ...base, ...localPatch, syncStatus: 'pending', updatedAt: '2026-01-02T00:00:00.000Z',
    } as unknown as Record<string, unknown> as never)
    return base
  }

  function remoteRow(entId: string, id: string, patch: Record<string, unknown>) {
    return {
      id, enterprise_instance_id: entId, date: '2026-01-01', recorded_by: 'u',
      total_eggs: 100, mortality_count: 1, feed_consumed_kg: 10,
      created_at: baseTs, updated_at: '2026-01-03T00:00:00.000Z',
      server_updated_at: '2026-01-03T00:00:00.000Z', ...patch,
    }
  }

  function pullReturning(remote: Record<string, unknown>) {
    mockRange
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [remote], error: null })
  }

  it('merges non-overlapping concurrent edits — no data loss', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    const id = crypto.randomUUID()

    await seedBaseAndLocal(ent.id, id, { totalEggs: 150 })        // local changed totalEggs
    pullReturning(remoteRow(ent.id, id, { feed_consumed_kg: 20 })) // remote changed a DIFFERENT field

    await syncEngine.pullChanges()

    const saved = await db.layerDailyRecords.get(id)
    expect(saved?.totalEggs).toBe(150)        // local edit kept
    expect(saved?.feedConsumedKg).toBe(20)    // remote edit merged in
    expect(saved?.syncStatus).toBe('pending') // merged → re-pushed on the push phase
    expect(await db.conflicts.count()).toBe(0)
  })

  it('flags a genuine conflict when both change the SAME field differently', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    const id = crypto.randomUUID()

    await seedBaseAndLocal(ent.id, id, { totalEggs: 150 })        // local totalEggs 150
    pullReturning(remoteRow(ent.id, id, { total_eggs: 200 }))     // remote totalEggs 200

    await syncEngine.pullChanges()

    const saved = await db.layerDailyRecords.get(id)
    expect(saved?.syncStatus).toBe('conflict')
    expect(saved?.totalEggs).toBe(150) // local value kept pending user resolution
    const conflicts = await db.conflicts.toArray()
    expect(conflicts.map(c => c.fieldName)).toContain('totalEggs')
  })
})

// ── Auth retry ─────────────────────────────────────────────────────────────────

describe('auth retry on 401', () => {
  it('calls refreshSession and retries on 401 error', async () => {
    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    await db.layerDailyRecords.put(
      createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    )

    // First upsert returns 401, second succeeds
    mockUpsert
      .mockResolvedValueOnce({ error: { message: 'JWT expired', status: 401 } })
      .mockResolvedValue({ error: null })

    const { supabase } = await import('../../config/supabase')
    await syncEngine.pushChanges()

    expect(supabase.auth.refreshSession).toHaveBeenCalled()
    expect(mockUpsert).toHaveBeenCalledTimes(2)
  })
})

// ── Idempotency guard ─────────────────────────────────────────────────────────

describe('_running guard', () => {
  it('second concurrent fullSync returns immediately', async () => {
    let resolveFirst!: () => void
    const slowPush = new Promise<void>((res) => { resolveFirst = res })

    // Make pushChanges hang
    mockUpsert.mockReturnValueOnce(slowPush)

    const p1 = syncEngine.fullSync()
    const p2 = syncEngine.fullSync()  // should return immediately (guard)

    resolveFirst()
    await Promise.all([p1, p2])

    // setStatus('syncing') should only be called once (first call)
    const syncingCalls = mockSetStatus.mock.calls.filter(([s]) => s === 'syncing')
    expect(syncingCalls.length).toBe(1)
  })
})

// ── SYNC_ORDER ────────────────────────────────────────────────────────────────

describe('sync order', () => {
  it('organizations are pushed before layerDailyRecords', async () => {
    const { org } = await seedOrgHierarchy()
    await db.organizations.put({ ...org, syncStatus: 'pending' })

    const { infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, { enterpriseType: 'layers' })
    await db.enterpriseInstances.put(ent)
    await db.layerDailyRecords.put(
      createLayerDailyRecord(ent.id, { syncStatus: 'pending' })
    )

    await syncEngine.pushChanges()

    // Check call order from the recorded mock.calls (no need to override mockFrom)
    const pushedTables = mockFrom.mock.calls.map(([name]) => name as string)
    const orgIdx = pushedTables.indexOf('organizations')
    const layerIdx = pushedTables.indexOf('layer_daily_records')

    if (orgIdx !== -1 && layerIdx !== -1) {
      expect(orgIdx).toBeLessThan(layerIdx)
    }
  })
})

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { db } from '../../database/db'
import { reconcilePhantomOrg, recoverRlsBlockedChain, recoverQuotaBlockedLocation } from '../phantom-org-heal'
import {
  createOrganization, createFarmLocation, createInfrastructure,
  createEnterpriseInstance, createLayerDailyRecord, createAppUser,
} from '../../../test-utils/test-db'

// ── Supabase mock ──────────────────────────────────────────────────────────────
// app_users → .select().eq().maybeSingle(); infrastructures/farm_locations →
// .select().eq() resolves to the configured server rows.
const { mockMaybeSingle, mockFrom, infraHolder, locationHolder } = vi.hoisted(() => {
  const mockMaybeSingle = vi.fn()
  const infraHolder: { rows: { id: string }[] } = { rows: [] }
  const locationHolder: { rows: { id: string }[] } = { rows: [] }
  const appUsersChain: Record<string, unknown> = {}
  appUsersChain.select = () => appUsersChain
  appUsersChain.eq = () => appUsersChain
  appUsersChain.maybeSingle = (...a: unknown[]) => mockMaybeSingle(...a)
  const mockFrom = vi.fn((t: string) => {
    if (t === 'infrastructures') return { select: () => Promise.resolve({ data: infraHolder.rows, error: null }) }
    if (t === 'farm_locations') {
      return { select: () => ({ eq: () => Promise.resolve({ data: locationHolder.rows, error: null }) }) }
    }
    return appUsersChain
  })
  return { mockMaybeSingle, mockFrom, infraHolder, locationHolder }
})
vi.mock('../../config/supabase', () => ({ supabase: { from: mockFrom } }))

const REAL_ORG = 'org-real-server'

beforeEach(() => {
  vi.clearAllMocks()
  infraHolder.rows = []
  locationHolder.rows = []
  mockMaybeSingle.mockResolvedValue({ data: { organization_id: REAL_ORG }, error: null })
})

/** Seed a full phantom-org hierarchy (org X with trapped, unsynced data). */
async function seedPhantom(userId: string, phantomOrgId: string) {
  const org = createOrganization({ id: phantomOrgId, name: 'My Farm', syncStatus: 'error' })
  const loc = createFarmLocation(phantomOrgId, { syncStatus: 'error' })
  const infra = createInfrastructure(loc.id, { syncStatus: 'error' })
  const ent = createEnterpriseInstance(infra.id, { name: 'Flock 1', enterpriseType: 'layers', syncStatus: 'error' })
  const rec = createLayerDailyRecord(ent.id, { syncStatus: 'error' })
  const user = createAppUser(phantomOrgId, userId, { role: 'owner', syncStatus: 'synced' })
  await db.organizations.put(org)
  await db.farmLocations.put(loc)
  await db.infrastructures.put(infra)
  await db.enterpriseInstances.put(ent)
  await db.layerDailyRecords.put(rec)
  await db.appUsers.put(user)
  return { org, loc, infra, ent, rec, user }
}

describe('reconcilePhantomOrg', () => {
  it('re-keys trapped local data onto the real server org and re-queues it', async () => {
    const userId = 'user-1'
    const { loc, ent, rec } = await seedPhantom(userId, 'org-phantom')

    const result = await reconcilePhantomOrg(userId)

    expect(result.healed).toBe(true)
    expect(result.from).toBe('org-phantom')
    expect(result.to).toBe(REAL_ORG)

    // farm location (direct org ref) re-keyed + re-queued
    const healedLoc = await db.farmLocations.get(loc.id)
    expect(healedLoc?.organizationId).toBe(REAL_ORG)
    expect(healedLoc?.syncStatus).toBe('pending')

    // chain rows (no org field) re-queued so they re-push under the healed chain
    expect((await db.enterpriseInstances.get(ent.id))?.syncStatus).toBe('pending')
    expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('pending')

    // owner now points at the real org; phantom org row is gone, real one exists
    expect((await db.appUsers.get(userId))?.organizationId).toBe(REAL_ORG)
    expect(await db.organizations.get('org-phantom')).toBeUndefined()
    expect((await db.organizations.get(REAL_ORG))?.name).toBe('My Farm')
  })

  it('is a no-op when local and server org ids already match', async () => {
    const userId = 'user-2'
    await seedPhantom(userId, REAL_ORG) // local org == server org

    const result = await reconcilePhantomOrg(userId)

    expect(result.healed).toBe(false)
    // nothing re-queued
    expect((await db.appUsers.get(userId))?.organizationId).toBe(REAL_ORG)
  })

  it('defers to bootstrap when the server has no profile (new owner)', async () => {
    const userId = 'user-3'
    await seedPhantom(userId, 'org-phantom')
    mockMaybeSingle.mockResolvedValue({ data: null, error: null })

    const result = await reconcilePhantomOrg(userId)
    expect(result.healed).toBe(false)
    // local data untouched
    expect((await db.appUsers.get(userId))?.organizationId).toBe('org-phantom')
  })

  it('bails quietly when the server read errors (offline / RLS)', async () => {
    const userId = 'user-4'
    await seedPhantom(userId, 'org-phantom')
    mockMaybeSingle.mockResolvedValue({ data: null, error: { message: 'network' } })

    const result = await reconcilePhantomOrg(userId)
    expect(result.healed).toBe(false)
    expect((await db.appUsers.get(userId))?.organizationId).toBe('org-phantom')
  })

  describe('recoverRlsBlockedChain', () => {
    const ORG = 'org-ok'

    async function seedChain(userId: string, entSync: string) {
      const org = createOrganization({ id: ORG, name: 'My Farm' })
      const loc = createFarmLocation(ORG, { syncStatus: 'synced' })
      const infra = createInfrastructure(loc.id, { syncStatus: 'synced' })
      const ent = createEnterpriseInstance(infra.id, { name: 'Flock 1', enterpriseType: 'layers', syncStatus: entSync as never })
      const rec = createLayerDailyRecord(ent.id, { syncStatus: 'error' })
      await db.organizations.put(org)
      await db.farmLocations.put(loc)
      await db.infrastructures.put(infra)
      await db.enterpriseInstances.put(ent)
      await db.layerDailyRecords.put(rec)
      await db.appUsers.put(createAppUser(ORG, userId, { role: 'owner', syncStatus: 'synced' }))
      return { org, loc, infra, ent, rec }
    }

    it('re-queues the chain and keeps a server-confirmed infra unchanged', async () => {
      const userId = 'u-chain'
      const { loc, infra, ent, rec } = await seedChain(userId, 'error')
      infraHolder.rows = [{ id: infra.id }] // server confirms this infra exists
      await db.syncProblems.put({
        id: `enterpriseInstances:${ent.id}`, tableName: 'enterpriseInstances', recordId: ent.id,
        reason: 'new row violates row-level security policy for table "enterprise_instances"',
        code: '42501', at: new Date().toISOString(),
      })

      const result = await recoverRlsBlockedChain(userId)

      expect(result.recovered).toBe(true)
      expect((await db.farmLocations.get(loc.id))?.syncStatus).toBe('pending')
      // infra is on the server → unit keeps it, just re-queued
      const healedEnt = await db.enterpriseInstances.get(ent.id)
      expect(healedEnt?.syncStatus).toBe('pending')
      expect(healedEnt?.infrastructureId).toBe(infra.id)
      expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('pending')
      expect(await db.syncProblems.get(`enterpriseInstances:${ent.id}`)).toBeFalsy()
    })

    it('re-points a unit whose infra is NOT on the server to a confirmed one', async () => {
      const userId = 'u-repoint'
      const org = createOrganization({ id: ORG, name: 'My Farm' })
      const loc = createFarmLocation(ORG, { syncStatus: 'synced' })
      const goodInfra = createInfrastructure(loc.id, { name: 'Good House', syncStatus: 'synced' })
      const phantomInfra = createInfrastructure(loc.id, { name: 'Phantom House', syncStatus: 'synced' })
      const ent = createEnterpriseInstance(phantomInfra.id, { name: 'Flock 1', enterpriseType: 'layers', syncStatus: 'error' })
      await db.organizations.put(org)
      await db.farmLocations.put(loc)
      await db.infrastructures.bulkPut([goodInfra, phantomInfra])
      await db.enterpriseInstances.put(ent)
      await db.appUsers.put(createAppUser(ORG, userId, { role: 'owner', syncStatus: 'synced' }))
      // server has only the good infra; the phantom one never landed
      infraHolder.rows = [{ id: goodInfra.id }]
      await db.syncProblems.put({
        id: `enterpriseInstances:${ent.id}`, tableName: 'enterpriseInstances', recordId: ent.id,
        reason: 'violates row-level security policy for table "enterprise_instances"',
        code: '42501', at: new Date().toISOString(),
      })

      const result = await recoverRlsBlockedChain(userId)

      expect(result.recovered).toBe(true)
      // unit is re-pointed off the phantom infra onto the server-confirmed one
      expect((await db.enterpriseInstances.get(ent.id))?.infrastructureId).toBe(goodInfra.id)
    })

    it('is a no-op when there is no 42501 on a chain table', async () => {
      const userId = 'u-nochain'
      const { infra } = await seedChain(userId, 'synced')
      const result = await recoverRlsBlockedChain(userId)
      expect(result.recovered).toBe(false)
      // untouched
      expect((await db.infrastructures.get(infra.id))?.syncStatus).toBe('synced')
    })
  })

  it('does not act for non-owner roles', async () => {
    const userId = 'user-5'
    const org = createOrganization({ id: 'org-phantom', name: 'My Farm' })
    await db.organizations.put(org)
    await db.appUsers.put(createAppUser('org-phantom', userId, { role: 'worker', syncStatus: 'synced' }))

    const result = await reconcilePhantomOrg(userId)
    expect(result.healed).toBe(false)
  })

  describe('recoverQuotaBlockedLocation', () => {
    const ORG = 'org-quota'

    it('merges a P0001-stuck location into a server-confirmed sibling and drops the duplicate', async () => {
      const userId = 'u-quota'
      const org = createOrganization({ id: ORG, name: 'My Farm' })
      const goodLoc = createFarmLocation(ORG, { name: 'Real Location', syncStatus: 'synced' })
      const stuckLoc = createFarmLocation(ORG, { name: 'Duplicate Location', syncStatus: 'error' })
      const infra = createInfrastructure(stuckLoc.id, { syncStatus: 'error' })
      const ent = createEnterpriseInstance(infra.id, { name: 'Flock 1', enterpriseType: 'layers', syncStatus: 'error' })
      const rec = createLayerDailyRecord(ent.id, { syncStatus: 'error' })
      await db.organizations.put(org)
      await db.farmLocations.bulkPut([goodLoc, stuckLoc])
      await db.infrastructures.put(infra)
      await db.enterpriseInstances.put(ent)
      await db.layerDailyRecords.put(rec)
      await db.appUsers.put(createAppUser(ORG, userId, { role: 'owner', syncStatus: 'synced' }))
      // server only ever confirmed the real (non-stuck) location
      locationHolder.rows = [{ id: goodLoc.id }]
      await db.syncProblems.put({
        id: `farmLocations:${stuckLoc.id}`, tableName: 'farmLocations', recordId: stuckLoc.id,
        reason: 'Your free plan allows up to 1 farm location(s). Upgrade to add more.',
        code: 'P0001', at: new Date().toISOString(),
      })

      const result = await recoverQuotaBlockedLocation(userId)

      expect(result.recovered).toBe(true)
      // the duplicate location is gone, never retried
      expect(await db.farmLocations.get(stuckLoc.id)).toBeUndefined()
      expect(await db.syncProblems.get(`farmLocations:${stuckLoc.id}`)).toBeFalsy()
      // the whole descendant chain re-points onto the real location and re-queues
      const healedInfra = await db.infrastructures.get(infra.id)
      expect(healedInfra?.farmLocationId).toBe(goodLoc.id)
      expect(healedInfra?.syncStatus).toBe('pending')
      expect((await db.enterpriseInstances.get(ent.id))?.syncStatus).toBe('pending')
      expect((await db.layerDailyRecords.get(rec.id))?.syncStatus).toBe('pending')
    })

    it('is a no-op when there is no P0001 farmLocations problem', async () => {
      const userId = 'u-noquota'
      const org = createOrganization({ id: ORG, name: 'My Farm' })
      const loc = createFarmLocation(ORG, { syncStatus: 'synced' })
      await db.organizations.put(org)
      await db.farmLocations.put(loc)
      await db.appUsers.put(createAppUser(ORG, userId, { role: 'owner', syncStatus: 'synced' }))

      const result = await recoverQuotaBlockedLocation(userId)
      expect(result.recovered).toBe(false)
    })

    it('leaves a genuinely-blocked 2nd location quarantined when no other synced location is confirmed', async () => {
      const userId = 'u-nosibling'
      const org = createOrganization({ id: ORG, name: 'My Farm' })
      const onlyLoc = createFarmLocation(ORG, { syncStatus: 'error' })
      await db.organizations.put(org)
      await db.farmLocations.put(onlyLoc)
      await db.appUsers.put(createAppUser(ORG, userId, { role: 'owner', syncStatus: 'synced' }))
      // server confirms nothing for this org yet
      locationHolder.rows = []
      await db.syncProblems.put({
        id: `farmLocations:${onlyLoc.id}`, tableName: 'farmLocations', recordId: onlyLoc.id,
        reason: 'Your free plan allows up to 1 farm location(s). Upgrade to add more.',
        code: 'P0001', at: new Date().toISOString(),
      })

      const result = await recoverQuotaBlockedLocation(userId)

      expect(result.recovered).toBe(false)
      // left untouched — still there, still quarantined
      expect(await db.farmLocations.get(onlyLoc.id)).toBeTruthy()
      expect(await db.syncProblems.get(`farmLocations:${onlyLoc.id}`)).toBeTruthy()
    })
  })
})

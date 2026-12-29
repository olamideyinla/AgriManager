import { describe, it, expect, beforeEach, vi } from 'vitest'
import { db } from '../../database/db'
import { reconcilePhantomOrg } from '../phantom-org-heal'
import {
  createOrganization, createFarmLocation, createInfrastructure,
  createEnterpriseInstance, createLayerDailyRecord, createAppUser,
} from '../../../test-utils/test-db'

// ── Supabase mock: app_users.select().eq().maybeSingle() ───────────────────────
const { mockMaybeSingle, mockFrom } = vi.hoisted(() => {
  const mockMaybeSingle = vi.fn()
  const chain = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: (...a: unknown[]) => mockMaybeSingle(...a) }
  return { mockMaybeSingle, mockFrom: vi.fn().mockReturnValue(chain) }
})
vi.mock('../../config/supabase', () => ({ supabase: { from: mockFrom } }))

const REAL_ORG = 'org-real-server'

beforeEach(() => {
  vi.clearAllMocks()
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

  it('does not act for non-owner roles', async () => {
    const userId = 'user-5'
    const org = createOrganization({ id: 'org-phantom', name: 'My Farm' })
    await db.organizations.put(org)
    await db.appUsers.put(createAppUser('org-phantom', userId, { role: 'worker', syncStatus: 'synced' }))

    const result = await reconcilePhantomOrg(userId)
    expect(result.healed).toBe(false)
  })
})

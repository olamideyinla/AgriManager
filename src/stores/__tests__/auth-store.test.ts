import { describe, it, expect, beforeEach, vi } from 'vitest'
import { db } from '../../core/database/db'
import { createAppUser, createOrganization } from '../../test-utils/test-db'

// ── Mocks ────────────────────────────────────────────────────────────────────
// auth-store imports supabase at module load — stub it so no network/config runs.
vi.mock('../../core/config/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}))

const mockPull = vi.fn()
vi.mock('../../core/sync/sync-engine', () => ({
  syncEngine: { pullChanges: (...a: unknown[]) => mockPull(...a), fullSync: vi.fn() },
}))

const mockSeed = vi.fn()
vi.mock('../../core/database/seed', () => ({
  seedInitialData: (...a: unknown[]) => mockSeed(...a),
}))

// org-bootstrap is imported by auth-store; stub to avoid supabase.rpc.
vi.mock('../../core/sync/org-bootstrap', () => ({ ensureOrgBootstrapped: vi.fn().mockResolvedValue(false) }))

import { resolveOwnerProfile } from '../auth-store'

const USER_ID = 'owner-1'
const ORG_ID = 'org-1'

beforeEach(async () => {
  vi.clearAllMocks()
  await db.appUsers.clear()
  await db.organizations.clear()
})

describe('resolveOwnerProfile', () => {
  it('returns the existing local profile without pulling or seeding', async () => {
    await db.organizations.put(createOrganization({ id: ORG_ID }))
    await db.appUsers.put(createAppUser(ORG_ID, USER_ID, { role: 'owner' }))

    const result = await resolveOwnerProfile({ userId: USER_ID, email: 'o@farm.test', fullName: 'Owner' })

    expect(result?.id).toBe(USER_ID)
    expect(mockPull).not.toHaveBeenCalled()
    expect(mockSeed).not.toHaveBeenCalled()
  })

  it('pulls the existing server org for a returning user — does NOT seed a new org', async () => {
    // No local profile yet (fresh device / post-clear). The pull "brings down"
    // the real server profile+org (simulated by writing them during pullChanges).
    mockPull.mockImplementation(async () => {
      await db.organizations.put(createOrganization({ id: ORG_ID, name: 'Real Farm' }))
      await db.appUsers.put(createAppUser(ORG_ID, USER_ID, { role: 'owner', syncStatus: 'synced' }))
    })

    const result = await resolveOwnerProfile({ userId: USER_ID, email: 'o@farm.test', fullName: 'Owner' })

    expect(mockPull).toHaveBeenCalledTimes(1)
    expect(mockSeed).not.toHaveBeenCalled()          // ← the regression guard
    expect(result?.organizationId).toBe(ORG_ID)       // adopted the REAL org
  })

  it('seeds a fresh org only when the server has no profile (new signup)', async () => {
    mockPull.mockResolvedValue(undefined)             // pull brings nothing
    mockSeed.mockImplementation(async () => {
      await db.organizations.put(createOrganization({ id: 'new-org' }))
      await db.appUsers.put(createAppUser('new-org', USER_ID, { role: 'owner' }))
    })

    const result = await resolveOwnerProfile({ userId: USER_ID, email: 'o@farm.test', fullName: 'Owner' })

    expect(mockPull).toHaveBeenCalledTimes(1)
    expect(mockSeed).toHaveBeenCalledTimes(1)
    expect(result?.id).toBe(USER_ID)
  })

  it('still seeds if the pull throws (offline) and no profile exists', async () => {
    mockPull.mockRejectedValue(new Error('Load failed'))
    mockSeed.mockImplementation(async () => {
      await db.organizations.put(createOrganization({ id: 'new-org' }))
      await db.appUsers.put(createAppUser('new-org', USER_ID, { role: 'owner' }))
    })

    const result = await resolveOwnerProfile({ userId: USER_ID, email: 'o@farm.test', fullName: 'Owner' })

    expect(mockSeed).toHaveBeenCalledTimes(1)
    expect(result?.id).toBe(USER_ID)
  })

  // Regression test for the phantom-org bug (see docs/audits/database-audit.md
  // §9): pullChanges() resolves successfully but reports a transient failure
  // on a specific table via its return value, instead of throwing. That's
  // "couldn't confirm", not "confirmed no profile" — must NOT seed a
  // duplicate org, unlike the fully-offline case above where pullChanges()
  // throws outright and there's no partial information to act on.
  it('does NOT seed when pullChanges reports a failed appUsers pull, even though no local profile exists', async () => {
    mockPull.mockResolvedValue(['appUsers']) // pull "succeeded" overall, but this table failed
    mockSeed.mockImplementation(async () => {
      await db.organizations.put(createOrganization({ id: 'new-org' }))
      await db.appUsers.put(createAppUser('new-org', USER_ID, { role: 'owner' }))
    })

    const result = await resolveOwnerProfile({ userId: USER_ID, email: 'o@farm.test', fullName: 'Owner' })

    expect(mockSeed).not.toHaveBeenCalled()
    expect(result).toBeNull()
  })
})

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { db } from '../../core/database/db'
import { createAppUser, createOrganization } from '../../test-utils/test-db'

// ── Mocks ────────────────────────────────────────────────────────────────────
// auth-store imports supabase at module load — stub it so no network/config runs.

const { authStateListeners } = vi.hoisted(() => ({
  authStateListeners: [] as Array<(event: string, session: unknown) => void>,
}))

vi.mock('../../core/config/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn((cb: (event: string, session: unknown) => void) => {
        authStateListeners.push(cb)
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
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

import { resolveOwnerProfile, useAuthStore } from '../auth-store'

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

// ── sessionExpired flag (remediation #30) ───────────────────────────────────
// Supabase fires the same 'SIGNED_OUT' event whether the user chose to sign
// out or their refresh token just stopped working — the store has to tell
// those apart itself so the sign-in screen can explain why the user landed
// there instead of silently looking like a random logout.

describe('sessionExpired', () => {
  beforeEach(async () => {
    authStateListeners.length = 0
    useAuthStore.setState({ hasInitialized: false, sessionExpired: false, isAuthenticated: false })
    await useAuthStore.getState().initialize()
  })

  it('does NOT set sessionExpired when signOut() is called deliberately', async () => {
    useAuthStore.setState({ isAuthenticated: true })

    const signOutPromise = useAuthStore.getState().signOut()
    // Simulate Supabase firing SIGNED_OUT as part of the same signOut() call.
    for (const listener of authStateListeners) listener('SIGNED_OUT', null)
    await signOutPromise

    expect(useAuthStore.getState().sessionExpired).toBe(false)
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('sets sessionExpired when SIGNED_OUT fires without signOut() having been called', async () => {
    useAuthStore.setState({ isAuthenticated: true })

    for (const listener of authStateListeners) listener('SIGNED_OUT', null)

    expect(useAuthStore.getState().sessionExpired).toBe(true)
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('clears a stale sessionExpired flag when a new sign-in attempt starts', async () => {
    useAuthStore.setState({ sessionExpired: true })

    void useAuthStore.getState().signInWithPhone('+15551234567')
    // signInWithPhone sets sessionExpired:false synchronously before awaiting Supabase.
    expect(useAuthStore.getState().sessionExpired).toBe(false)
  })
})

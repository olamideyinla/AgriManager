import { describe, it, expect, vi, beforeEach } from 'vitest'
import { db } from '../../database/db'
import { ensureOrgBootstrapped } from '../org-bootstrap'
import { supabase } from '../../config/supabase'
import type { AppUser } from '../../../shared/types'
import type { Organization } from '../../../shared/types/organization'

vi.mock('../../config/supabase', () => ({ supabase: { rpc: vi.fn() } }))

const rpc = vi.mocked(supabase.rpc)

const USER_ID = '11111111-1111-1111-1111-111111111111'
const ORG_ID = '22222222-2222-2222-2222-222222222222'
const ts = '2026-12-25T00:00:00.000Z'

function makeOrg(over: Partial<Organization> = {}): Organization {
  return { id: ORG_ID, name: 'Test Farm', country: 'NG', currency: 'NGN', defaultUnitSystem: 'metric', createdAt: ts, updatedAt: ts, syncStatus: 'pending', ...over } as Organization
}
function makeOwner(over: Partial<AppUser> = {}): AppUser {
  return { id: USER_ID, organizationId: ORG_ID, email: 'o@farm.com', fullName: 'Owner One', role: 'owner', assignedFarmLocationIds: [], assignedInfrastructureIds: [], isActive: true, createdAt: ts, updatedAt: ts, syncStatus: 'pending', ...over } as AppUser
}

beforeEach(() => {
  rpc.mockReset()
  rpc.mockResolvedValue({ data: ORG_ID, error: null } as never)
})

describe('ensureOrgBootstrapped', () => {
  it('calls the RPC and marks org + owner synced for a pending owner', async () => {
    await db.organizations.add(makeOrg())
    await db.appUsers.add(makeOwner())

    const result = await ensureOrgBootstrapped(USER_ID)

    expect(result).toBe(true)
    expect(rpc).toHaveBeenCalledWith('create_organization_for_owner', expect.objectContaining({
      p_org_id: ORG_ID,
      p_org_name: 'Test Farm',
      p_country: 'NG',
      p_currency: 'NGN',
      p_default_unit_system: 'metric',
      p_user_email: 'o@farm.com',
      p_user_full_name: 'Owner One',
    }))
    expect((await db.organizations.get(ORG_ID))?.syncStatus).toBe('synced')
    expect((await db.appUsers.get(USER_ID))?.syncStatus).toBe('synced')
  })

  it('throws and does NOT mark synced if the RPC errors', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } } as never)
    await db.organizations.add(makeOrg())
    await db.appUsers.add(makeOwner())

    await expect(ensureOrgBootstrapped(USER_ID)).rejects.toBeTruthy()
    expect((await db.appUsers.get(USER_ID))?.syncStatus).toBe('pending')
  })

  it('is a no-op when the owner profile is already synced', async () => {
    await db.organizations.add(makeOrg({ syncStatus: 'synced' }))
    await db.appUsers.add(makeOwner({ syncStatus: 'synced' }))

    expect(await ensureOrgBootstrapped(USER_ID)).toBe(false)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('does not bootstrap for a non-owner (invited member)', async () => {
    await db.organizations.add(makeOrg())
    await db.appUsers.add(makeOwner({ role: 'worker' }))

    expect(await ensureOrgBootstrapped(USER_ID)).toBe(false)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('is a no-op when nothing was seeded locally', async () => {
    expect(await ensureOrgBootstrapped(USER_ID)).toBe(false)
    expect(rpc).not.toHaveBeenCalled()
  })
})

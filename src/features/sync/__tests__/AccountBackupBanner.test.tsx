import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { db } from '../../../core/database/db'
import { useAuthStore } from '../../../stores/auth-store'
import { createAppUser, createOrganization } from '../../../test-utils/test-db'
import { AccountBackupBanner } from '../AccountBackupBanner'

// ensureOrgBootstrapped calls supabase.rpc; stub a success so Retry marks rows synced.
const mockRpc = vi.fn().mockResolvedValue({ error: null })
vi.mock('../../../core/config/supabase', () => ({
  supabase: { rpc: (...a: unknown[]) => mockRpc(...a) },
}))
// Keep the sync engine inert — we're testing the banner, not a full sync.
vi.mock('../../../core/sync/sync-engine', () => ({
  syncEngine: { fullSync: vi.fn().mockResolvedValue(undefined) },
}))

const ORG_ID = 'org-bb-1'
const USER_ID = 'user-bb-1'

async function seedOwner(syncStatus: 'pending' | 'synced') {
  await db.organizations.put(createOrganization({ id: ORG_ID, syncStatus }))
  await db.appUsers.put(createAppUser(ORG_ID, USER_ID, { role: 'owner', syncStatus }))
  useAuthStore.setState({ appUser: { id: USER_ID, organizationId: ORG_ID, role: 'owner' } as any })
}

beforeEach(async () => {
  vi.clearAllMocks()
  await db.appUsers.clear()
  await db.organizations.clear()
})

describe('AccountBackupBanner', () => {
  it('shows when the owner profile is not backed up (pending)', async () => {
    await seedOwner('pending')
    render(<AccountBackupBanner />)
    expect(await screen.findByText(/isn't backed up/i)).toBeTruthy()
  })

  it('renders nothing when the profile is already synced', async () => {
    await seedOwner('synced')
    const { container } = render(<AccountBackupBanner />)
    // give the live query a tick; it should resolve to false → render null
    await waitFor(() => expect(container.textContent).toBe(''))
  })

  it('renders nothing for non-owner roles', async () => {
    await db.appUsers.put(createAppUser(ORG_ID, USER_ID, { role: 'worker', syncStatus: 'pending' }))
    useAuthStore.setState({ appUser: { id: USER_ID, organizationId: ORG_ID, role: 'worker' } as any })
    const { container } = render(<AccountBackupBanner />)
    await waitFor(() => expect(container.textContent).toBe(''))
  })

  it('Retry bootstraps the org and dismisses the banner on success', async () => {
    await seedOwner('pending')
    render(<AccountBackupBanner />)
    const btn = await screen.findByRole('button', { name: /retry/i })
    fireEvent.click(btn)

    await waitFor(() => expect(mockRpc).toHaveBeenCalledWith('create_organization_for_owner', expect.anything()))
    // ensureOrgBootstrapped marks the local rows synced → banner disappears
    await waitFor(() => expect(screen.queryByText(/isn't backed up/i)).toBeNull())
    expect((await db.appUsers.get(USER_ID))?.syncStatus).toBe('synced')
  })
})

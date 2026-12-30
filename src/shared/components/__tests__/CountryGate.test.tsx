import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { CountryGate } from '../CountryGate'
import { useAuthStore } from '../../../stores/auth-store'
import { db } from '../../../core/database/db'
import { seedOrgHierarchy } from '../../../test-utils/test-db'

afterEach(() => {
  cleanup()
  useAuthStore.setState({ appUser: null })
})

describe('CountryGate', () => {
  it('blocks an owner whose org has no country', async () => {
    const { org, user } = await seedOrgHierarchy()
    await db.organizations.update(org.id, { country: undefined })
    useAuthStore.setState({ appUser: { ...user, role: 'owner' } })

    render(<CountryGate><div>App content</div></CountryGate>)

    expect(await screen.findByText(/one more thing/i)).toBeInTheDocument()
    expect(screen.queryByText('App content')).not.toBeInTheDocument()
  })

  it('does not block a non-owner even if the org has no country', async () => {
    const { org, user } = await seedOrgHierarchy()
    await db.organizations.update(org.id, { country: undefined })
    useAuthStore.setState({ appUser: { ...user, role: 'worker' } })

    render(<CountryGate><div>App content</div></CountryGate>)

    expect(await screen.findByText('App content')).toBeInTheDocument()
  })

  it('does not block an owner once the org has a country', async () => {
    const { org, user } = await seedOrgHierarchy()
    await db.organizations.update(org.id, { country: 'NG' })
    useAuthStore.setState({ appUser: { ...user, role: 'owner' } })

    render(<CountryGate><div>App content</div></CountryGate>)

    expect(await screen.findByText('App content')).toBeInTheDocument()
  })
})

import { describe, it, expect } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import EnterprisesPage from '../EnterprisesPage'
import { useAuthStore } from '../../../stores/auth-store'
import { useSubscriptionStore } from '../../../stores/subscription-store'
import { db } from '../../../core/database/db'
import { seedOrgHierarchy, createEnterpriseInstance } from '../../../test-utils/test-db'

describe('EnterprisesPage — free-plan production-unit limit', () => {
  it('shows "Add Units" when under the free limit (3)', async () => {
    const { infra, user } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    useAuthStore.setState({ user: { id: user.id } as never, appUser: user })
    useSubscriptionStore.setState({ tier: 'free' })

    render(<MemoryRouter><EnterprisesPage /></MemoryRouter>)

    expect(await screen.findByRole('button', { name: /add units/i })).toBeInTheDocument()
    expect(screen.queryByText(/reached your plan's production-unit limit/i)).not.toBeInTheDocument()
  })

  it('hides "Add Units" and shows the upgrade banner at the free limit (3)', async () => {
    const { infra, user } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    useAuthStore.setState({ user: { id: user.id } as never, appUser: user })
    useSubscriptionStore.setState({ tier: 'free' })

    render(<MemoryRouter><EnterprisesPage /></MemoryRouter>)

    await waitFor(() => {
      expect(screen.getByText(/reached your plan's production-unit limit/i)).toBeInTheDocument()
    })
    expect(screen.queryByRole('button', { name: /^add units$/i })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /upgrade/i }).length).toBeGreaterThan(0)
  })

  it('does not gate a Pro-tier org (limit 10)', async () => {
    const { infra, user } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    useAuthStore.setState({ user: { id: user.id } as never, appUser: user })
    useSubscriptionStore.setState({ tier: 'pro' })

    render(<MemoryRouter><EnterprisesPage /></MemoryRouter>)

    expect(await screen.findByRole('button', { name: /add units/i })).toBeInTheDocument()
  })
})

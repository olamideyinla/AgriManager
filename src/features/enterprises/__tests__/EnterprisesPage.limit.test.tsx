import { describe, it, expect } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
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

  it('keeps "Add Units" visible at the free limit, but clicking it paywalls instead of opening the wizard', async () => {
    const { infra, user } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    await db.enterpriseInstances.put(createEnterpriseInstance(infra.id))
    useAuthStore.setState({ user: { id: user.id } as never, appUser: user })
    useSubscriptionStore.setState({ tier: 'free' })

    render(
      <MemoryRouter initialEntries={['/enterprises']}>
        <Routes>
          <Route path="/enterprises" element={<EnterprisesPage />} />
          <Route path="/settings/subscription" element={<div>Subscription Page</div>} />
          <Route path="/farm-setup" element={<div>Farm Setup Wizard</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText(/reached your plan's production-unit limit/i)).toBeInTheDocument()
    })
    const addButton = screen.getByRole('button', { name: /add units/i })
    expect(addButton).toBeInTheDocument()

    fireEvent.click(addButton)

    expect(await screen.findByText('Subscription Page')).toBeInTheDocument()
    expect(screen.queryByText('Farm Setup Wizard')).not.toBeInTheDocument()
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

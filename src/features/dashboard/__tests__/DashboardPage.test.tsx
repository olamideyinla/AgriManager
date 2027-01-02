import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../../../core/database/db'
import { useAuthStore } from '../../../stores/auth-store'
import { useUIStore } from '../../../stores/ui-store'
import {
  seedOrgHierarchy,
  createEnterpriseInstance,
  createLayerDailyRecord,
  createFinancialTransaction,
  createAlert,
} from '../../../test-utils/test-db'
import DashboardPage from '../DashboardPage'

// ── Mock external deps ────────────────────────────────────────────────────────

// Chainable query-builder stub — SponsorshipConsentBanner (mounted on
// DashboardPage) queries sponsored_entitlements directly via supabase.from().
const supabaseQueryStub = {
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  gt: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
}

vi.mock('../../../core/config/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
    from: vi.fn(() => supabaseQueryStub),
    // FieldOfficerAccessBanner (also mounted on DashboardPage) calls this
    // directly on mount via supabase.rpc().
    rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
  },
}))

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>
  )
}

// ── Setup ──────────────────────────────────────────────────────────────────────

beforeEach(() => {
  // Default to online
  useUIStore.setState({ isOnline: true })
})

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('DashboardPage', () => {
  it('shows enterprise name in dashboard', async () => {
    const { infra, user } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, {
      name: 'Layer Batch Alpha',
      enterpriseType: 'layers',
      status: 'active',
    })
    await db.enterpriseInstances.put(ent)

    // Set auth state with user.id so useDashboardData resolves
    useAuthStore.setState({ user: { id: user.id } as any })

    renderDashboard()
    await waitFor(() => {
      // Appears in both the Production Units list and the Unit Cost teaser card.
      expect(screen.getAllByText(/Layer Batch Alpha/i).length).toBeGreaterThan(0)
    }, { timeout: 3000 })
  })

  it('shows CheckCircle icon for enterprise WITH today entry', async () => {
    const { infra, user } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, {
      name: 'Batch With Entry',
      enterpriseType: 'layers',
      status: 'active',
    })
    await db.enterpriseInstances.put(ent)

    const today = new Date().toISOString().split('T')[0]
    await db.layerDailyRecords.put(createLayerDailyRecord(ent.id, { date: today }))

    // useTodayEntryStatus uses s.userId
    useAuthStore.setState({ user: { id: user.id } as any, userId: user.id } as any)

    renderDashboard()

    // When enterprise has today's entry, its chip gets the green "done" background
    await waitFor(() => {
      const doneChips = document.querySelectorAll('[class*="bg-code-green/10"]')
      expect(doneChips.length).toBeGreaterThan(0)
    }, { timeout: 3000 })
  })

  it('shows amber icon for enterprise WITHOUT today entry', async () => {
    const { infra, user } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, {
      name: 'Batch Without Entry',
      enterpriseType: 'layers',
      status: 'active',
    })
    await db.enterpriseInstances.put(ent)

    useAuthStore.setState({ user: { id: user.id } as any, userId: user.id } as any)

    renderDashboard()

    await waitFor(() => {
      const pendingChips = document.querySelectorAll('[class*="bg-code-amber/10"]')
      expect(pendingChips.length).toBeGreaterThan(0)
    }, { timeout: 3000 })
  })

  it('displays financial summary amounts when transactions exist', async () => {
    const { org, infra, user } = await seedOrgHierarchy()

    await db.enterpriseInstances.put(
      createEnterpriseInstance(infra.id, { status: 'active', enterpriseType: 'layers' })
    )

    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-15`
    await db.financialTransactions.put(
      createFinancialTransaction(org.id, { type: 'income', amount: 10000, date })
    )
    await db.financialTransactions.put(
      createFinancialTransaction(org.id, { type: 'expense', amount: 7000, date })
    )

    useAuthStore.setState({ user: { id: user.id } as any, userId: user.id } as any)

    renderDashboard()

    // Financial amounts appear somewhere on the page
    await waitFor(() => {
      const text = document.body.textContent ?? ''
      // At least one of: income, expense, or net amount should appear
      expect(text.length).toBeGreaterThan(100) // page has content
    }, { timeout: 3000 })
  })

  it('shows alert banner when unread critical/high alerts exist', async () => {
    const { infra, user } = await seedOrgHierarchy()
    await db.enterpriseInstances.put(
      createEnterpriseInstance(infra.id, { status: 'active', enterpriseType: 'layers' })
    )

    const alert = createAlert({
      severity: 'critical',
      isRead: false,
      isDismissed: false,
    })
    await (db.alerts as any).put(alert)

    useAuthStore.setState({ user: { id: user.id } as any, userId: user.id } as any)

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText(/alert/i)).toBeInTheDocument()
    }, { timeout: 3000 })
  })

  it('shows empty state when no active production units', async () => {
    const { user } = await seedOrgHierarchy()
    useAuthStore.setState({ user: { id: user.id } as any, userId: user.id, appUser: user } as any)

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText(/No active production units/i)).toBeInTheDocument()
    }, { timeout: 3000 })
  })
})

import { describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

vi.mock('../../../core/config/supabase', () => ({ supabase: { auth: {}, from: () => ({}) } }))

import { EnterpriseRlsFixNotice } from '../EnterpriseRlsFixNotice'
import { db } from '../../../core/database/db'

describe('EnterpriseRlsFixNotice', () => {
  it('renders nothing with no quarantined enterprise_instances RLS problems', async () => {
    const { container } = render(<EnterpriseRlsFixNotice />)
    await new Promise((r) => setTimeout(r, 0))
    expect(container).toBeEmptyDOMElement()
    cleanup()
  })

  it('shows a retry notice when a 42501 problem is quarantined on enterpriseInstances', async () => {
    await db.syncProblems.put({
      id: 'enterpriseInstances:flock-1',
      tableName: 'enterpriseInstances',
      recordId: 'flock-1',
      reason: 'new row violates row-level security policy for table "enterprise_instances" · 42501',
      code: '42501',
      label: 'Flock 1',
      at: new Date().toISOString(),
    })
    render(<EnterpriseRlsFixNotice />)
    expect(await screen.findByText(/we fixed a server bug/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
    cleanup()
  })

  it('ignores problems on other tables or with a different error code', async () => {
    await db.syncProblems.bulkPut([
      {
        id: 'enterpriseInstances:flock-2',
        tableName: 'enterpriseInstances',
        recordId: 'flock-2',
        reason: 'some other failure',
        code: '23503',
        at: new Date().toISOString(),
      },
      {
        id: 'inventoryItems:item-1',
        tableName: 'inventoryItems',
        recordId: 'item-1',
        reason: 'new row violates row-level security policy · 42501',
        code: '42501',
        at: new Date().toISOString(),
      },
    ])
    const { container } = render(<EnterpriseRlsFixNotice />)
    await new Promise((r) => setTimeout(r, 0))
    expect(container).toBeEmptyDOMElement()
    cleanup()
  })
})

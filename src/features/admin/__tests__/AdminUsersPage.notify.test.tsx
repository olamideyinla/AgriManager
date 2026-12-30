import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const mockRpc = vi.fn()
const mockGetSession = vi.fn().mockResolvedValue({ data: { session: { access_token: 'tok-123' } } })

vi.mock('../../../core/config/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    auth: { getSession: () => mockGetSession() },
  },
}))

vi.mock('../../../core/config/env', () => ({
  env: { supabaseUrl: 'https://project.supabase.co' },
}))

vi.mock('../../../stores/auth-store', () => ({
  useAuthStore: (sel: (s: { signOut: () => void }) => unknown) => sel({ signOut: vi.fn() }),
}))

import AdminUsersPage from '../AdminUsersPage'

const SYNC_HEALTH_ROW = {
  user_id: 'u1',
  email: 'stuck@example.com',
  full_name: 'Stuck User',
  organization_name: 'Test Farm',
  last_sync_at: new Date().toISOString(),
  pending_count: 0,
  problem_count: 2,
  last_problem_reason: 'new row violates row-level security policy · 42501',
  last_problem_table: 'enterpriseInstances',
  notified_at: null,
  updated_at: new Date().toISOString(),
}

describe('AdminUsersPage — notify flow', () => {
  beforeEach(() => {
    mockRpc.mockReset()
    mockRpc.mockImplementation((fn: string) => {
      if (fn === 'admin_list_registered_users') return Promise.resolve({ data: [], error: null })
      if (fn === 'admin_list_sync_health') return Promise.resolve({ data: [SYNC_HEALTH_ROW], error: null })
      if (fn === 'admin_mark_sync_health_notified') return Promise.resolve({ data: null, error: null })
      return Promise.resolve({ data: null, error: null })
    })
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ sent: true }) }) as never
  })

  it('opens compose prefilled, sends via send-notice, then marks notified', async () => {
    render(<MemoryRouter><AdminUsersPage /></MemoryRouter>)

    const messageBtn = await screen.findByRole('button', { name: /^message$/i })
    fireEvent.click(messageBtn)

    const subjectInput = await screen.findByDisplayValue(/sync issue in your account has been fixed/i)
    expect(subjectInput).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^send$/i }))

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        'https://project.supabase.co/functions/v1/send-notice',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ Authorization: 'Bearer tok-123' }),
        }),
      )
    })

    const [, options] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0]
    const sentBody = JSON.parse(options.body)
    expect(sentBody.to).toBe('stuck@example.com')
    expect(sentBody.bodyHtml).toContain('<p>')

    await waitFor(() => {
      expect(mockRpc).toHaveBeenCalledWith('admin_mark_sync_health_notified', { p_user_id: 'u1' })
    })
  })
})

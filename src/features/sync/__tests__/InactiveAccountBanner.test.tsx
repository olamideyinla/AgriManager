import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { InactiveAccountBanner } from '../InactiveAccountBanner'
import { useAuthStore } from '../../../stores/auth-store'

const setAppUser = (isActive: boolean | undefined) =>
  useAuthStore.setState({ appUser: isActive === undefined ? null : ({ id: 'u1', role: 'manager', isActive } as never) })

afterEach(() => {
  cleanup()
  useAuthStore.setState({ appUser: null })
})

describe('InactiveAccountBanner', () => {
  it('shows a clear message when the account is inactive', () => {
    setAppUser(false)
    render(<InactiveAccountBanner />)
    expect(screen.getByText(/account is inactive/i)).toBeInTheDocument()
  })

  it('renders nothing for an active account', () => {
    setAppUser(true)
    const { container } = render(<InactiveAccountBanner />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing while there is no profile yet (loading)', () => {
    setAppUser(undefined)
    const { container } = render(<InactiveAccountBanner />)
    expect(container).toBeEmptyDOMElement()
  })
})

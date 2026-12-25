/**
 * Guards the conversion analytics on the shared contact / demo form:
 *  - a completed *demo* submission fires the `demo_booked` key event,
 *  - a completed *contact* submission does not (it only fires the generic event).
 *
 * See docs/seo/measurement.md — `demo_booked` feeds the "Qualified demo bookings" KPI.
 */
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ContactSection } from '../ContactSection'
import { trackEvent } from '../../../../shared/utils/analytics'

// Analytics is a thin wrapper — assert on the call, don't hit any provider.
vi.mock('../../../../shared/utils/analytics', () => ({ trackEvent: vi.fn() }))

// The form lazy-imports the Supabase client only on submit; stub a successful insert.
vi.mock('../../../../core/config/supabase', () => ({
  supabase: { from: () => ({ insert: () => Promise.resolve({ error: null }) }) },
}))

beforeAll(() => {
  // useScrollReveal uses IntersectionObserver, which jsdom doesn't provide.
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return [] }
  } as unknown as typeof IntersectionObserver
})

beforeEach(() => vi.mocked(trackEvent).mockClear())

/** Fills every required field with valid values and solves the arithmetic captcha. */
function completeForm() {
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'farmer@example.com' } })
  fireEvent.change(screen.getByPlaceholderText('+254 712 345 678'), { target: { value: '+254712345678' } })
  fireEvent.change(screen.getByPlaceholderText('How can we help you?'), { target: { value: 'I would like to see a demo for my layer farm.' } })

  const challenge = screen.getByText(/what is/i).textContent ?? ''
  const [, a, b] = challenge.match(/(\d+)\s*\+\s*(\d+)/) ?? []
  fireEvent.change(screen.getByPlaceholderText('Your answer'), { target: { value: String(Number(a) + Number(b)) } })
}

describe('ContactSection analytics', () => {
  it('fires demo_booked on a successful demo submission', async () => {
    render(<MemoryRouter><ContactSection standalone source="demo" /></MemoryRouter>)
    completeForm()
    fireEvent.click(screen.getByRole('button', { name: /send message/i }))

    await waitFor(() => expect(screen.getByText(/message sent/i)).toBeInTheDocument())
    expect(trackEvent).toHaveBeenCalledWith('demo_booked', { source: 'demo' })
  })

  it('does NOT fire demo_booked on a contact submission', async () => {
    render(<MemoryRouter><ContactSection source="contact" /></MemoryRouter>)
    completeForm()
    fireEvent.click(screen.getByRole('button', { name: /send message/i }))

    await waitFor(() => expect(screen.getByText(/message sent/i)).toBeInTheDocument())
    expect(trackEvent).toHaveBeenCalledWith('Contact Form Submitted', { source: 'contact' })
    expect(trackEvent).not.toHaveBeenCalledWith('demo_booked', expect.anything())
  })

  it('associates every field label with its input (accessibility)', () => {
    render(<MemoryRouter><ContactSection source="contact" /></MemoryRouter>)
    // getByLabelText only resolves when label htmlFor/id (or aria-label*) is wired up.
    expect(screen.getByLabelText(/name/i)).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText(/phone/i)).toHaveAttribute('type', 'tel')
    expect(screen.getByLabelText(/message/i).tagName).toBe('TEXTAREA')
    expect(screen.getByLabelText(/what is/i)).toHaveAttribute('inputMode', 'numeric')
  })
})

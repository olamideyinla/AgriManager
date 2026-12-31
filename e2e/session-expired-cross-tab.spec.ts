import { test, expect } from '@playwright/test'
import { generateTestAccount, cleanupTestAccount } from './support/test-account'

test.describe('Session-expired banner (remediation #30) — cross-tab signal, no explicit signOut() in this tab', () => {
  const account = generateTestAccount()

  test.afterAll(async () => {
    await cleanupTestAccount(account.email)
  })

  test('a tab that did NOT call signOut() still shows "session expired" when another tab signs out', async ({ browser }) => {
    const context = await browser.newContext()
    const tabA = await context.newPage()
    const tabB = await context.newPage()

    // Tab A: real signup, lands authenticated on /dashboard.
    await tabA.goto('/auth/signup')
    await tabA.getByRole('textbox', { name: 'John Farmer' }).fill(account.fullName)
    await tabA.getByRole('textbox', { name: 'you@example.com' }).fill(account.email)
    await tabA.getByRole('button', { name: 'Next' }).click()
    await tabA.getByRole('textbox', { name: 'My Farm' }).fill(account.farmName)
    await tabA.getByRole('combobox').selectOption('NG')
    await tabA.getByRole('button', { name: 'Next' }).click()
    await tabA.getByRole('textbox', { name: 'At least 6 characters' }).fill(account.password)
    await tabA.getByRole('textbox', { name: 'Re-enter password' }).fill(account.password)
    await tabA.getByRole('button', { name: 'Create Account' }).click()
    await expect(tabA).toHaveURL(/\/dashboard/, { timeout: 15_000 })

    // Tab B: separate tab, same browser context → shares localStorage, so it
    // picks up the same session on load without signing in again.
    await tabB.goto('/dashboard')
    await expect(tabB).toHaveURL(/\/dashboard/, { timeout: 15_000 })

    // Tab B signs out for real (its own module-level `intentionalSignOut` flag
    // is set in tab B's JS realm only — tab A has no way to see it).
    await tabB.goto('/more')
    await tabB.getByRole('button', { name: 'Sign Out' }).click()
    await expect(tabB).toHaveURL(/\/auth\/(signin|welcome)/, { timeout: 15_000 })

    // Tab A never called signOut() itself. It only learns the session is gone
    // via supabase-js's cross-tab BroadcastChannel relaying the SIGNED_OUT
    // event — exactly the "refresh token died elsewhere" case this feature
    // targets. ProtectedRoute should redirect it to /auth/welcome with the
    // distinct session-expired banner, not a silent logout.
    await expect(tabA).toHaveURL(/\/auth\/welcome/, { timeout: 15_000 })
    await expect(tabA.getByText('Your session expired. Please sign in again.')).toBeVisible()

    await context.close()
  })
})

import { test, expect } from '@playwright/test'
import { generateTestAccount, cleanupTestAccount } from './support/test-account'
import { signUpAndSetUpFirstUnit, recordFirstDailyEntry } from './support/flows'

test.describe('Sign out → sign back in → data is still there', () => {
  const account = generateTestAccount()

  test.afterAll(async () => {
    await cleanupTestAccount(account.email)
  })

  test('a real sign-in restores the account and pulls previously-recorded data', async ({ page }) => {
    await signUpAndSetUpFirstUnit(page, account)
    await recordFirstDailyEntry(page)

    // Sign out — this is a real server round-trip (supabase.auth.signOut()),
    // not just a client-side state reset.
    await page.goto('/more')
    await page.getByRole('button', { name: 'Sign Out' }).click()
    await expect(page).toHaveURL(/\/auth\/signin/)

    // Sign back in with the real credentials — validates the actual
    // password auth path end to end, not just that a session happens to
    // still be valid.
    await page.getByRole('textbox', { name: 'you@example.com' }).fill(account.email)
    await page.getByRole('textbox', { name: '••••••' }).fill(account.password)
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 })

    // The unit and today's entry recorded before sign-out must still be
    // visible — proves the account's data round-tripped through the server,
    // not just that it survived in local-only storage.
    await expect(page.getByText('Flock 1', { exact: true }).first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(/400 eggs today/).first()).toBeVisible()
  })
})

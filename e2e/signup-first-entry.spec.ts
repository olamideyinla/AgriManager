import { test, expect } from '@playwright/test'
import { generateTestAccount, cleanupTestAccount } from './support/test-account'
import { signUpAndSetUpFirstUnit, recordFirstDailyEntry } from './support/flows'

test.describe('Signup → first production unit → first daily entry', () => {
  const account = generateTestAccount()

  test.afterAll(async () => {
    await cleanupTestAccount(account.email)
  })

  test('a brand-new owner can sign up, set up one unit, and record today\'s data', async ({ page }) => {
    await signUpAndSetUpFirstUnit(page, account)
    await recordFirstDailyEntry(page)

    // The record should be immediately visible back on the dashboard.
    await page.goto('/dashboard')
    await expect(page.getByText('Active Units')).toBeVisible()
    await expect(page.getByText('1', { exact: true }).first()).toBeVisible()
    await expect(page.getByText(/400 eggs today/).first()).toBeVisible()
  })
})

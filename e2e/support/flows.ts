import { expect, type Page } from '@playwright/test'

export interface TestAccount {
  email: string
  password: string
  fullName: string
  farmName: string
}

/**
 * Signs up a brand-new owner account through the real 3-step signup form,
 * then completes the 4-step onboarding wizard with one Laying Hens unit,
 * landing on /daily-entry. Mirrors the exact flow interactively verified
 * against production before this suite was written — see
 * docs/audits/remediation-plan.md item 11 / test-results.md §5.
 */
export async function signUpAndSetUpFirstUnit(page: Page, account: TestAccount): Promise<void> {
  await page.goto('/auth/signup')

  // Step 1 of 3 — personal details
  await page.getByRole('textbox', { name: 'John Farmer' }).fill(account.fullName)
  await page.getByRole('textbox', { name: 'you@example.com' }).fill(account.email)
  await page.getByRole('button', { name: 'Next' }).click()

  // Step 2 of 3 — farm details
  await page.getByRole('textbox', { name: 'My Farm' }).fill(account.farmName)
  await page.getByRole('combobox').selectOption('NG')
  await page.getByRole('button', { name: 'Next' }).click()

  // Step 3 of 3 — password
  await page.getByRole('textbox', { name: 'At least 6 characters' }).fill(account.password)
  await page.getByRole('textbox', { name: 'Re-enter password' }).fill(account.password)
  await page.getByRole('button', { name: 'Create Account' }).click()

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 })

  // Onboarding wizard, triggered from the empty-dashboard CTA
  await page.getByRole('button', { name: 'Add production unit' }).click()
  await expect(page).toHaveURL(/\/farm-setup/)

  // Step 1 of 5 — Your Farm
  await page.getByRole('textbox', { name: 'e.g. Green Valley Farm' }).fill(account.farmName)
  await page.getByRole('button', { name: 'Next →' }).click()

  // Step 2 of 5 — Infrastructure: pick Laying Hens, accept the default "House 1"
  await page.getByRole('button', { name: '🐓 Laying Hens' }).click()
  await page.getByRole('button', { name: 'Next →' }).click()

  // Step 3 of 5 — Current Stock: give the pre-created flock a real bird count
  await page.getByRole('spinbutton', { name: '0' }).fill('500')
  await page.getByRole('button', { name: 'Next →' }).click()

  // Step 4 of 5 — Preferences: defaults are fine
  await page.getByRole('button', { name: 'Save & Finish' }).click()

  await expect(page.getByRole('heading', { name: "You're All Set!" })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: "Enter Today's Data →" }).click()
  await expect(page).toHaveURL(/\/daily-entry/)
}

/**
 * Fills and saves today's daily-entry record for the single pending unit
 * created by signUpAndSetUpFirstUnit. Field order on this form is fixed and
 * was confirmed by direct observation against production (the numeric
 * inputs have no distinguishing accessible name, so position is the only
 * reliable handle): 0=Morning eggs, 1=Evening eggs, 2=Broken, 3=Rejected,
 * 4=Hens alive today, 5=Feed consumed (kg).
 */
export async function recordFirstDailyEntry(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Pending/ }).click()
  await expect(page.getByRole('heading', { name: 'Egg Collection' })).toBeVisible()

  const spinbuttons = page.getByRole('spinbutton')
  await spinbuttons.nth(0).fill('400') // Morning eggs
  await spinbuttons.nth(5).fill('50')  // Feed consumed (kg)

  await page.getByRole('button', { name: 'SAVE' }).click()
  await expect(page.getByRole('button', { name: 'Saved!' })).toBeVisible({ timeout: 10_000 })
}

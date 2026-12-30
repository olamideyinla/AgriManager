import { defineConfig, devices } from '@playwright/test'

/**
 * E2E suite runs against real production (www.agrimanagerx.com) — there is no
 * staging Supabase project for this app (see docs/audits/system-architecture.md
 * §5). Each test creates its own disposable, uniquely-tagged test account and
 * deletes it afterward (see e2e/support/test-account.ts) — never touches real
 * user data. Deliberately serial (workers: 1): these tests create real rows
 * against a shared production database; running them concurrently has no
 * benefit here and only adds cleanup-ordering risk.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'https://www.agrimanagerx.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})

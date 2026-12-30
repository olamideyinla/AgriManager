import { createClient } from '@supabase/supabase-js'

/**
 * Every E2E-created account is tagged with this prefix in a Gmail
 * plus-alias (delivers to the real admin inbox, so the welcome email is
 * verifiably real, but is trivially greppable/identifiable as test data —
 * same pattern used for manual live verification throughout this project's
 * history). Never reuse this prefix for anything else.
 */
const TEST_EMAIL_PREFIX = 'olamide.eyinla+e2e-'
const TEST_PASSWORD = 'E2eTestPass123!'

export function generateTestAccount() {
  const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return {
    email: `${TEST_EMAIL_PREFIX}${tag}@gmail.com`,
    password: TEST_PASSWORD,
    fullName: 'E2E Test Owner',
    farmName: `E2E Test Farm ${tag}`,
  }
}

/**
 * Service-role admin client for cleanup only — never used to drive the app
 * itself (the tests interact purely through the real UI). Requires
 * SUPABASE_SERVICE_ROLE_KEY as an env var; throws clearly if missing rather
 * than silently skipping cleanup and leaving real rows behind in production.
 */
function adminClient() {
  const url = process.env.E2E_SUPABASE_URL ?? 'https://fixcmlmzcwndxscptqff.supabase.co'
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not set — required to clean up E2E test accounts after a run. ' +
      'Set it as a local env var (never commit it) or a CI secret.'
    )
  }
  return createClient(url, key, { auth: { persistSession: false } })
}

/**
 * Deletes everything a signup created: the auth.users row (admin API —
 * does NOT cascade to app data, see below) and the organizations row (DB
 * foreign keys cascade from there through farm_locations, app_users,
 * enterprise data, etc. — confirmed live via pg_constraint before relying
 * on it here). Safe to call even if signup never completed — every step
 * is wrapped so a missing user/org is a no-op, not a failure.
 */
export async function cleanupTestAccount(email: string): Promise<void> {
  const admin = adminClient()

  const { data: usersPage } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 })
  const user = usersPage?.users.find((u) => u.email === email)
  if (!user) return

  const { data: appUser } = await admin
    .from('app_users')
    .select('organization_id')
    .eq('id', user.id)
    .maybeSingle()

  await admin.auth.admin.deleteUser(user.id)

  if (appUser?.organization_id) {
    await admin.from('organizations').delete().eq('id', appUser.organization_id)
  }
}

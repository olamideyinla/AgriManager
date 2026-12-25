# Fix: "Sync error" on dashboard — organizations RLS bootstrap

## Symptom
On `/dashboard` the header shows a red **"Sync error"**, but the app otherwise works.

## Root cause (confirmed)
The app is offline-first, so the dashboard reads local IndexedDB (Dexie) and works regardless of the cloud. On startup the sync engine runs a full sync; the live error was:

```
POST .../rest/v1/organizations?on_conflict=id
42501: new row violates row-level security policy for table "organizations"
```

`organizations` had RLS enabled with **only `org_select` and `org_update` policies — no INSERT policy** (`002_rls_policies.sql`). Every other synced table got a write policy; `organizations` was missed (likely on the assumption orgs would be created server-side). But orgs are created **client-side** at sign-up (`seedInitialData`) and pushed via an `upsert` (`INSERT … ON CONFLICT`), whose INSERT check runs even for the update-on-conflict case. `organizations` is the first table in `SYNC_ORDER`, so the sync aborted on step one → `status = 'error'`.

A second, deeper instance of the same problem: the owner's own `app_users` row also can't be created through RLS — `users_insert` requires `get_user_org_id() = org AND role = 'owner'`, but a brand-new user has no `app_users` row yet, so `get_user_org_id()` is `NULL`. A permissive self-insert policy would be unsafe (a user could point their profile at someone else's `organization_id` → org takeover) and risks the RLS recursion already patched in 018/027.

## The fix (two parts)

### 1. `supabase/migrations/033_fix_org_insert_policy.sql`
Adds the missing `org_insert` policy (`WITH CHECK (true)` for `authenticated`). Read/update stay gated by `get_user_org_id()`, so this does not widen data access — an org row a user isn't a member of is still unreadable. This also lets ordinary org edits sync via upsert.

### 2. `supabase/migrations/034_bootstrap_org_rpc.sql` + client change
A `SECURITY DEFINER` RPC `create_organization_for_owner(...)` creates the org **and** the caller's owner profile in one controlled operation (bypassing the RLS chicken-and-egg) with guards:
- must be authenticated;
- **idempotent** — if the caller already has a profile, it returns their org;
- **anti-takeover** — refuses to attach the caller to an org that already has members.

Client (`src/core/sync/org-bootstrap.ts` → `ensureOrgBootstrapped`), wired into sign-up and sign-in in `auth-store.ts`:
- after sign-up (or on first sign-in if email confirmation delayed the session), calls the RPC, then marks the local `organizations` + owner `app_users` rows `synced` so the generic sync never retries the failing insert;
- safe to call repeatedly (idempotent, guarded to owners only, no-op once synced);
- **non-fatal** — wrapped in try/catch so a failure never blocks authentication.

> Why org/app_users were **not** removed from the sync push: excluding them would stop org-name / profile / team-invite edits from syncing. Instead, creation is owned by the RPC and the bootstrapped rows are marked `synced`, so no failing insert is attempted while edits still sync normally.

## Deployment (order matters)
Per the project's Supabase deploy note, the CLI can't reach the app's project — **run the SQL in the dashboard SQL editor**:

1. Apply **`033_fix_org_insert_policy.sql`**, then **`034_bootstrap_org_rpc.sql`** in the Supabase dashboard (SQL editor) on the production project.
2. Deploy the client (Vercel). The client change is backward-safe: if deployed before the SQL, the RPC call just fails non-fatally (no regression); once the SQL is live, bootstrap succeeds on next sign-in.

### Self-healing for already-affected accounts
Existing owners stuck in the broken state have local `organizations`/`app_users` rows still marked `pending`. On their next sign-in, `ensureOrgBootstrapped` runs (owner + pending → calls the RPC), which creates the server rows and marks them synced; the subsequent full sync then pushes their remaining org-scoped data (which previously couldn't resolve `get_user_org_id()`). No manual data migration needed.

## Verification
- Typecheck clean; eslint 0 errors; **335 tests pass** including 5 new unit tests for `ensureOrgBootstrapped` (happy path marks synced + calls RPC with correct params; RPC error → throws & stays pending; idempotent when already synced; skips non-owners; no-op when nothing seeded).
- **Not verified against the live database** (no access from here): the two migrations must be applied in the Supabase dashboard, after which confirm on a fresh sign-up that the Network tab shows the `organizations` upsert returning 2xx and the header indicator reads "Synced".

## Security notes
- No weakening of read access: `org_select`/`org_update`/`users_*` are unchanged.
- The one new broad grant (`org_insert WITH CHECK (true)`) only permits inserting org rows that remain invisible/unmodifiable to non-members; the takeover-sensitive `app_users` insert is handled exclusively by the guarded `SECURITY DEFINER` RPC, not a permissive policy.
- The RPC is `EXECUTE`-granted to `authenticated` only; revoked from `public`/`anon`.

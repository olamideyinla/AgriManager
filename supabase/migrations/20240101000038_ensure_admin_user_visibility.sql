-- ── Migration 036: Ensure admin-wide user/org visibility ─────────────────────
-- The admin dashboard reads every org's users via app_users. The baseline RLS
-- policy (users_select) only exposes a caller's OWN organization, so without an
-- admin-wide SELECT policy the admin page silently shows just their own org
-- (e.g. 4 users) even when the database holds many more.
--
-- 011_admin_policies.sql added these policies, but if it was never applied to a
-- project the admin under-counts. This migration is idempotent (drop-if-exists
-- then create), so it is safe to run/re-run in the Supabase SQL editor.

drop policy if exists "admin select app_users" on public.app_users;
create policy "admin select app_users"
  on public.app_users
  for select
  to authenticated
  using (auth.email() = 'olamide.eyinla@gmail.com');

drop policy if exists "admin select organizations" on public.organizations;
create policy "admin select organizations"
  on public.organizations
  for select
  to authenticated
  using (auth.email() = 'olamide.eyinla@gmail.com');

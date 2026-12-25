-- ── Migration 033: add the missing INSERT policy on organizations ──────────────
--
-- Bug: `organizations` has RLS enabled with only `org_select` and `org_update`
-- policies (see 002_rls_policies.sql). With no INSERT policy, Postgres denies
-- every insert. The offline-first client creates the org locally at sign-up and
-- the sync engine pushes it with an UPSERT (INSERT ... ON CONFLICT), whose
-- INSERT WITH CHECK is evaluated even for the update-on-conflict case — so the
-- first synced table failed with:
--   42501: new row violates row-level security policy for table "organizations"
-- which aborted the whole sync and showed "Sync error" on the dashboard.
--
-- Fix: allow authenticated users to INSERT an organization. This does NOT widen
-- read access — `org_select`/`org_update` remain gated by get_user_org_id(), so
-- a row a user is not a member of is never readable or updatable by them. The
-- secure creation path is the create_organization_for_owner() RPC (migration
-- 034); this policy additionally lets ordinary org edits sync via UPSERT.

DROP POLICY IF EXISTS "org_insert" ON public.organizations;

CREATE POLICY "org_insert" ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

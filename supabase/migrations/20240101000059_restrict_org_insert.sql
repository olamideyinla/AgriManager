-- ── Migration 059: close the no-rate-limit gap on organizations INSERT ─────────
-- See docs/audits/database-audit.md §4, remediation-plan.md item 23.
--
-- Problem: `org_insert` (migration 033) is `WITH CHECK (true)` for any
-- authenticated user — needed only so the sync engine's UPSERT of an
-- already-linked org (INSERT ... ON CONFLICT) doesn't fail its INSERT-branch
-- check. But as written, any authenticated account can directly
-- `.from('organizations').insert({ id: <random>, ... })` and create unlimited
-- orphaned organization rows — unreadable/unusable (org_select/org_update
-- still gate on get_user_org_id()), but unbounded table growth with no limit
-- or cost to the attacker.
--
-- Real org creation already goes through create_organization_for_owner()
-- (migration 034), a SECURITY DEFINER RPC that bypasses RLS entirely and is
-- the only path that ever creates a row for a brand-new org id. No client
-- code calls `.from('organizations').insert(...)` directly (confirmed by
-- grep) — the sync engine's generic upsert is the only caller, and it only
-- ever pushes the row for the caller's own already-linked org. So this
-- policy's INSERT branch only needs to permit that one case.
--
-- Fix: restrict WITH CHECK to id = get_user_org_id() — the row being
-- inserted/upserted must be the organization the caller is already an active
-- member of. Zero functional impact on the legitimate upsert-your-own-org
-- path; closes the arbitrary-row-creation path entirely.

DROP POLICY IF EXISTS "org_insert" ON public.organizations;

CREATE POLICY "org_insert" ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (id = get_user_org_id());

-- ── Migration 075: let institution owners delete a cohort ──────────────────
-- Phase 3 deliberately gave owners INSERT/UPDATE but no DELETE on
-- institution_cohorts, reasoning cohorts should be soft-retired via status
-- like partner_agreements. User feedback from live testing: creation
-- without deletion is a real gap for a test/wrong cohort, not just
-- retirement. Safe to allow — sponsored_entitlements.cohort_id is
-- ON DELETE SET NULL, so deleting a cohort only unassigns its entitlements
-- from that cohort, it never touches the entitlements themselves.

DROP POLICY IF EXISTS "institution_owners_delete_cohorts" ON public.institution_cohorts;
CREATE POLICY "institution_owners_delete_cohorts" ON public.institution_cohorts
  FOR DELETE TO authenticated
  USING (public.is_institution_owner(institution_id));

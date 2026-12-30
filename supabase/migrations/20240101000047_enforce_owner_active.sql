-- ============================================================
-- 047 — An owner must never be inactive (permanent guard)
-- ============================================================
-- Root cause of the enterprise_instances 42501 failures: an owner's app_users row
-- had is_active = false. get_user_role() filters `AND is_active = TRUE`, so it
-- returned null, and the enterprise_write WITH CHECK
--   (get_user_role() = ANY('{owner,manager}') AND infra_in_user_org(...))
-- failed on every production-unit insert — while org-scoped tables (farms/infra,
-- which key off get_user_org_id(), no is_active filter) kept syncing. The owner is
-- created is_active = TRUE everywhere (schema default + bootstrap RPC + client), so
-- the false was written later by an UPDATE (legacy client / direct edit) that synced.
--
-- This guard makes it impossible to recur, from ANY source: a BEFORE INSERT/UPDATE
-- trigger coerces an owner's is_active back to TRUE. Coerce (not RAISE) so a stray
-- client push isn't rejected/quarantined — it's silently corrected, and because the
-- row is modified the server_updated_at trigger bumps, so the correction pulls back
-- down to every device. Non-owner members can still be legitimately deactivated.
--
-- Also repairs any currently-inactive owners. Idempotent.
-- Apply via the Supabase dashboard SQL editor.
-- ============================================================

CREATE OR REPLACE FUNCTION public.enforce_owner_active()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'owner' AND NEW.is_active IS DISTINCT FROM TRUE THEN
    NEW.is_active := TRUE;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_owner_active ON public.app_users;
CREATE TRIGGER trg_enforce_owner_active
  BEFORE INSERT OR UPDATE ON public.app_users
  FOR EACH ROW EXECUTE FUNCTION public.enforce_owner_active();

-- Repair any owner currently flagged inactive (the live incident + any others).
UPDATE public.app_users
SET is_active = TRUE
WHERE role = 'owner' AND is_active IS DISTINCT FROM TRUE;

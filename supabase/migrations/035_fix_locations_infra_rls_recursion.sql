-- ── Migration 035: fix infinite recursion between farm_locations & infrastructures
--
-- Error: 42P17 "infinite recursion detected in policy for relation farm_locations"
-- (surfaced during sync once org/app_users bootstrap was fixed in 033/034).
--
-- Cause: two SELECT policies reference each other's table, so evaluating one
-- re-applies the other's RLS, forever:
--   • farm_locations.locations_select contains
--       id IN (SELECT farm_location_id FROM infrastructures WHERE …)   → infra RLS
--   • infrastructures.infra_select contains
--       farm_location_id IN (SELECT id FROM farm_locations WHERE …)    → locations RLS
--
-- Fix (same pattern as 018): move each cross-table lookup into a SECURITY DEFINER
-- helper that bypasses RLS, then recreate the two SELECT policies to call the
-- helpers instead of sub-selecting the other RLS-protected table. Access
-- semantics are preserved exactly (IN (subquery) == = ANY(array of same rows)).
-- No other sync table forms a cycle: enterprise_* and the daily-record tables
-- use the self-contained SECURITY DEFINER user_can_access_enterprise(); inventory
-- and org-scoped tables use get_user_org_id(); none reference back.

-- ── Helpers (SECURITY DEFINER → run as owner, skip RLS, no recursion) ───────────

-- Location ids belonging to the caller's organisation.
CREATE OR REPLACE FUNCTION public.user_org_location_ids()
RETURNS UUID[] LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(id), '{}'::uuid[])
  FROM public.farm_locations
  WHERE organization_id = get_user_org_id();
$$;

-- Location ids that contain one of the caller's assigned infrastructures
-- (for supervisor/worker scoping).
CREATE OR REPLACE FUNCTION public.user_infra_location_ids()
RETURNS UUID[] LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(DISTINCT farm_location_id), '{}'::uuid[])
  FROM public.infrastructures
  WHERE id = ANY(get_user_infra_ids());
$$;

REVOKE EXECUTE ON FUNCTION public.user_org_location_ids()   FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.user_org_location_ids()   TO authenticated;
REVOKE EXECUTE ON FUNCTION public.user_infra_location_ids() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.user_infra_location_ids() TO authenticated;

-- ── Recreate farm_locations SELECT policy without the infrastructures subquery ──

DROP POLICY IF EXISTS "locations_select" ON public.farm_locations;

CREATE POLICY "locations_select" ON public.farm_locations
  FOR SELECT USING (
    organization_id = get_user_org_id()
    AND (
      get_user_role() IN ('owner', 'viewer')
      OR (
        get_user_role() = 'manager' AND (
          array_length(get_user_location_ids(), 1) IS NULL
          OR id = ANY(get_user_location_ids())
        )
      )
      OR (
        get_user_role() IN ('supervisor', 'worker')
        AND id = ANY(public.user_infra_location_ids())
      )
    )
  );

-- ── Recreate infrastructures SELECT policy without the farm_locations subquery ──

DROP POLICY IF EXISTS "infra_select" ON public.infrastructures;

CREATE POLICY "infra_select" ON public.infrastructures
  FOR SELECT USING (
    farm_location_id = ANY(public.user_org_location_ids())
    AND (
      get_user_role() IN ('owner', 'viewer')
      OR (
        get_user_role() = 'manager' AND (
          array_length(get_user_location_ids(), 1) IS NULL
          OR farm_location_id = ANY(get_user_location_ids())
        )
      )
      OR (
        get_user_role() IN ('supervisor', 'worker')
        AND id = ANY(get_user_infra_ids())
      )
    )
  );

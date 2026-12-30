-- ============================================================
-- 048 — Fix enterprise_instances SELECT/UPDATE RLS self-reference
-- ============================================================
-- Root cause of the recurring enterprise_instances 42501 on brand-new Flocks:
-- "enterprise_select" and "enterprise_update" call user_can_access_enterprise(id),
-- which self-joins back onto enterprise_instances to resolve org/infra from the
-- row's own id. PostgREST upserts request the row back (RETURNING), and Postgres
-- evaluates the SELECT policy as part of the SAME statement that inserts the row —
-- a self-referential subquery cannot see a row its own statement is still
-- inserting, so EXISTS is false and the RETURNING clause fails with 42501, even
-- though the user has full rights. Proven via impersonated INSERT...RETURNING in
-- a rolled-back transaction: fails with the self-referencing policy, succeeds once
-- the policy keys off infrastructure_id (a column already on the row, no self-join
-- needed) instead of id.
--
-- Only enterprise_instances' OWN select/update policies hit this — every other
-- user_can_access_enterprise(enterprise_instance_id) usage is on a CHILD table
-- referencing an already-committed enterprise_instances row, which is unaffected.
-- That function is left untouched for those callers.
-- Apply via the Supabase dashboard SQL editor.
-- ============================================================

CREATE OR REPLACE FUNCTION public.user_can_access_enterprise_infra(p_infrastructure_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM infrastructures inf
    JOIN farm_locations fl ON fl.id = inf.farm_location_id
    JOIN app_users au ON au.id = auth.uid()
    WHERE inf.id = p_infrastructure_id
      AND au.organization_id = fl.organization_id
      AND au.is_active = TRUE
      AND (
        au.role IN ('owner')
        OR (
          au.role = 'manager' AND (
            array_length(au.assigned_farm_location_ids, 1) IS NULL
            OR fl.id = ANY(au.assigned_farm_location_ids)
          )
        )
        OR (
          au.role IN ('supervisor', 'worker') AND
          inf.id = ANY(au.assigned_infrastructure_ids)
        )
        OR au.role = 'viewer'
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.user_can_access_enterprise_infra(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.user_can_access_enterprise_infra(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.user_can_access_enterprise_infra(UUID) TO authenticated;

DROP POLICY IF EXISTS "enterprise_select" ON enterprise_instances;
CREATE POLICY "enterprise_select" ON enterprise_instances
  FOR SELECT USING (user_can_access_enterprise_infra(infrastructure_id));

DROP POLICY IF EXISTS "enterprise_update" ON enterprise_instances;
CREATE POLICY "enterprise_update" ON enterprise_instances
  FOR UPDATE USING (
    user_can_access_enterprise_infra(infrastructure_id)
    AND get_user_role() IN ('owner', 'manager', 'supervisor')
  );

-- ── Migration 076: mortality visibility for field officers/cohorts ────────
-- The only thing a field officer could see before this was bounded
-- location/production-unit counts (field_officer_get_farm_summary).
-- Mortality is the one farm-health metric with a consistent meaning across
-- sectors (unlike "productivity", which has no universal formula — FCR/
-- HDP/EPEF/milk-yield/harvest-yield all differ per enterprise type, and the
-- fish FCR proxy is explicitly a weak estimate client-side — deliberately
-- deferred, not built here). Field name varies per sector though:
-- mortality_count (layers/broilers/pigs/rabbit/custom_animal), deaths
-- (cattle), estimated_mortality (fish); crops have no mortality concept.
-- Access model unchanged from Phase 4: reuses field_officer_assignments
-- exactly as-is, no new consent type. A cohort view silently omits any
-- farm the caller doesn't hold an active assignment for — sponsorship
-- alone never implies data visibility.

-- Internal row-generator, NOT exposed to PostgREST (no GRANT to
-- authenticated below) — it has no authorization check of its own, so the
-- two public functions below must each verify access before calling it.
CREATE OR REPLACE FUNCTION public.field_officer_mortality_rows_unchecked(p_organization_id uuid, p_days integer)
RETURNS TABLE (
  enterprise_id        uuid,
  enterprise_name      text,
  enterprise_type      text,
  initial_stock_count  integer,
  current_stock_count  integer,
  mortality_count      bigint,
  mortality_pct        numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH org_enterprises AS (
    SELECT ei.id, ei.name, ei.enterprise_type, ei.initial_stock_count, ei.current_stock_count
    FROM public.enterprise_instances ei
    JOIN public.infrastructures inf ON inf.id = ei.infrastructure_id
    JOIN public.farm_locations fl   ON fl.id  = inf.farm_location_id
    WHERE fl.organization_id = p_organization_id
      AND ei.status = 'active'
      AND ei.enterprise_type NOT IN ('crop_annual', 'crop_perennial')
  ),
  mortality AS (
    SELECT enterprise_instance_id, sum(mortality_count) AS mc FROM public.layer_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
    UNION ALL
    SELECT enterprise_instance_id, sum(mortality_count) FROM public.broiler_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
    UNION ALL
    SELECT enterprise_instance_id, sum(deaths) FROM public.cattle_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
    UNION ALL
    SELECT enterprise_instance_id, sum(estimated_mortality) FROM public.fish_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
    UNION ALL
    SELECT enterprise_instance_id, sum(mortality_count) FROM public.pig_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
    UNION ALL
    SELECT enterprise_instance_id, sum(mortality_count) FROM public.rabbit_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
    UNION ALL
    SELECT enterprise_instance_id, sum(mortality_count) FROM public.custom_animal_daily_records
      WHERE date >= current_date - p_days GROUP BY enterprise_instance_id
  )
  SELECT
    oe.id, oe.name, oe.enterprise_type, oe.initial_stock_count, oe.current_stock_count,
    coalesce(m.mc, 0)::bigint,
    CASE WHEN oe.initial_stock_count > 0
      THEN round((coalesce(m.mc, 0)::numeric / oe.initial_stock_count) * 100, 2)
      ELSE 0
    END
  FROM org_enterprises oe
  LEFT JOIN mortality m ON m.enterprise_instance_id = oe.id;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_mortality_rows_unchecked(uuid, integer) FROM PUBLIC;

-- ── Per-farm view (the "individual farm" parity the user asked for) ───────

CREATE OR REPLACE FUNCTION public.field_officer_get_farm_mortality(p_organization_id uuid, p_days integer DEFAULT 30)
RETURNS TABLE (
  enterprise_id        uuid,
  enterprise_name      text,
  enterprise_type      text,
  initial_stock_count  integer,
  current_stock_count  integer,
  mortality_count      bigint,
  mortality_pct        numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_assignment public.field_officer_assignments%ROWTYPE;
BEGIN
  SELECT * INTO v_assignment
  FROM public.field_officer_assignments
  WHERE field_officer_user_id = auth.uid()
    AND organization_id = p_organization_id
    AND status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active field officer assignment for this organization';
  END IF;

  INSERT INTO public.field_officer_access_log (organization_id, field_officer_user_id, institution_id, action)
  VALUES (p_organization_id, auth.uid(), v_assignment.institution_id, 'view_mortality');

  RETURN QUERY
  SELECT * FROM public.field_officer_mortality_rows_unchecked(p_organization_id, p_days);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_get_farm_mortality(uuid, integer) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.field_officer_get_farm_mortality(uuid, integer) TO authenticated;

-- ── Cohort rollup — aggregates only the cohort's farms the CALLER already
-- has an active assignment for; any other farm in the cohort is silently
-- omitted, never errored on. ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.field_officer_get_cohort_mortality(p_cohort_id uuid)
RETURNS TABLE (
  organization_id      uuid,
  organization_name    text,
  enterprise_id        uuid,
  enterprise_name      text,
  enterprise_type      text,
  initial_stock_count  integer,
  current_stock_count  integer,
  mortality_count      bigint,
  mortality_pct        numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_institution_id uuid;
  r RECORD;
BEGIN
  SELECT institution_id INTO v_institution_id FROM public.institution_cohorts WHERE id = p_cohort_id;
  IF v_institution_id IS NULL THEN
    RAISE EXCEPTION 'Cohort not found';
  END IF;

  FOR r IN
    SELECT DISTINCT se.organization_id, o.name AS organization_name
    FROM public.sponsored_entitlements se
    JOIN public.organizations o ON o.id = se.organization_id
    JOIN public.field_officer_assignments fa
      ON fa.organization_id = se.organization_id
     AND fa.field_officer_user_id = auth.uid()
     AND fa.status = 'active'
    WHERE se.cohort_id = p_cohort_id
  LOOP
    INSERT INTO public.field_officer_access_log (organization_id, field_officer_user_id, institution_id, action)
    VALUES (r.organization_id, auth.uid(), v_institution_id, 'view_mortality');

    RETURN QUERY
    SELECT r.organization_id, r.organization_name,
           fm.enterprise_id, fm.enterprise_name, fm.enterprise_type,
           fm.initial_stock_count, fm.current_stock_count, fm.mortality_count, fm.mortality_pct
    FROM public.field_officer_mortality_rows_unchecked(r.organization_id, 30) fm;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_get_cohort_mortality(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.field_officer_get_cohort_mortality(uuid) TO authenticated;

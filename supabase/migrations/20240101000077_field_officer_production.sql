-- ── Migration 077: extend mortality view to "production" (mortality +
-- non-financial outputs) ───────────────────────────────────────────────────
-- User feedback while live-testing Phase 5 (migration 076): productivity
-- should include "Outputs per farm" — explicitly NOT financial information
-- (no cost/revenue figures here; that stays out of scope, same reasoning as
-- the original field-officer-summary scope cut). Outputs are defensible
-- only where a DIRECT, non-ratio quantity already exists in the daily
-- records — no fabricated proxies (the weak fish FCR estimate stays
-- excluded): eggs (layers), milk (cattle_dairy only — cattle_beef shares
-- the same table but has no milk column with real data), piglets born
-- (pigs_breeding only), kits born (rabbit), harvest kg (crops — which were
-- excluded from the mortality view entirely since crops have no mortality
-- concept, but DO have a real output: harvest_quantity_kg). Broilers,
-- cattle_beef, pigs_growfinish, fish, and custom_animal have no direct
-- output figure worth exposing — they're returned with null output, not a
-- guessed one.
--
-- Changing the RETURNS TABLE shape requires dropping the old functions
-- first (same reasoning as migration 072's cohort_id parameter addition).
-- Renamed mortality→production since the functions now cover both.

DROP FUNCTION IF EXISTS public.field_officer_get_cohort_mortality(uuid);
DROP FUNCTION IF EXISTS public.field_officer_get_farm_mortality(uuid, integer);
DROP FUNCTION IF EXISTS public.field_officer_mortality_rows_unchecked(uuid, integer);

CREATE OR REPLACE FUNCTION public.field_officer_production_rows_unchecked(p_organization_id uuid, p_days integer)
RETURNS TABLE (
  enterprise_id        uuid,
  enterprise_name      text,
  enterprise_type      text,
  initial_stock_count  integer,
  current_stock_count  integer,
  mortality_count      bigint,
  mortality_pct        numeric,
  output_label         text,
  output_value         numeric,
  output_unit          text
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
  ),
  output AS (
    SELECT oe.id AS enterprise_instance_id, 'Eggs' AS label, sum(r.total_eggs)::numeric AS val, 'eggs' AS unit
      FROM org_enterprises oe JOIN public.layer_daily_records r ON r.enterprise_instance_id = oe.id
      WHERE oe.enterprise_type = 'layers' AND r.date >= current_date - p_days
      GROUP BY oe.id
    UNION ALL
    SELECT oe.id, 'Milk', sum(r.milk_yield_liters), 'liters'
      FROM org_enterprises oe JOIN public.cattle_daily_records r ON r.enterprise_instance_id = oe.id
      WHERE oe.enterprise_type = 'cattle_dairy' AND r.date >= current_date - p_days
      GROUP BY oe.id
    UNION ALL
    SELECT oe.id, 'Piglets Born', sum(r.birth_count), 'piglets'
      FROM org_enterprises oe JOIN public.pig_daily_records r ON r.enterprise_instance_id = oe.id
      WHERE oe.enterprise_type = 'pigs_breeding' AND r.date >= current_date - p_days
      GROUP BY oe.id
    UNION ALL
    SELECT oe.id, 'Kits Born', sum(r.birth_count), 'kits'
      FROM org_enterprises oe JOIN public.rabbit_daily_records r ON r.enterprise_instance_id = oe.id
      WHERE oe.enterprise_type = 'rabbit' AND r.date >= current_date - p_days
      GROUP BY oe.id
    UNION ALL
    SELECT oe.id, 'Harvest', sum(r.harvest_quantity_kg), 'kg'
      FROM org_enterprises oe JOIN public.crop_activity_records r ON r.enterprise_instance_id = oe.id
      WHERE oe.enterprise_type IN ('crop_annual', 'crop_perennial')
        AND r.activity_type = 'harvesting' AND r.date >= current_date - p_days
      GROUP BY oe.id
  )
  SELECT
    oe.id, oe.name, oe.enterprise_type, oe.initial_stock_count, oe.current_stock_count,
    CASE WHEN oe.enterprise_type IN ('crop_annual', 'crop_perennial') THEN NULL
         ELSE coalesce(m.mc, 0)::bigint
    END,
    CASE WHEN oe.enterprise_type IN ('crop_annual', 'crop_perennial') THEN NULL
         WHEN oe.initial_stock_count > 0 THEN round((coalesce(m.mc, 0)::numeric / oe.initial_stock_count) * 100, 2)
         ELSE 0
    END,
    o.label, o.val, o.unit
  FROM org_enterprises oe
  LEFT JOIN mortality m ON m.enterprise_instance_id = oe.id
  LEFT JOIN output o    ON o.enterprise_instance_id = oe.id;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_production_rows_unchecked(uuid, integer) FROM PUBLIC;

-- ── Per-farm view ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.field_officer_get_farm_production(p_organization_id uuid, p_days integer DEFAULT 30)
RETURNS TABLE (
  enterprise_id        uuid,
  enterprise_name      text,
  enterprise_type      text,
  initial_stock_count  integer,
  current_stock_count  integer,
  mortality_count      bigint,
  mortality_pct        numeric,
  output_label         text,
  output_value         numeric,
  output_unit          text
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
  VALUES (p_organization_id, auth.uid(), v_assignment.institution_id, 'view_production');

  RETURN QUERY
  SELECT * FROM public.field_officer_production_rows_unchecked(p_organization_id, p_days);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_get_farm_production(uuid, integer) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.field_officer_get_farm_production(uuid, integer) TO authenticated;

-- ── Cohort rollup — same silent-omission rule as before ───────────────────

CREATE OR REPLACE FUNCTION public.field_officer_get_cohort_production(p_cohort_id uuid)
RETURNS TABLE (
  organization_id      uuid,
  organization_name    text,
  enterprise_id        uuid,
  enterprise_name      text,
  enterprise_type      text,
  initial_stock_count  integer,
  current_stock_count  integer,
  mortality_count      bigint,
  mortality_pct        numeric,
  output_label         text,
  output_value         numeric,
  output_unit          text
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
    VALUES (r.organization_id, auth.uid(), v_institution_id, 'view_production');

    RETURN QUERY
    SELECT r.organization_id, r.organization_name,
           fm.enterprise_id, fm.enterprise_name, fm.enterprise_type,
           fm.initial_stock_count, fm.current_stock_count, fm.mortality_count, fm.mortality_pct,
           fm.output_label, fm.output_value, fm.output_unit
    FROM public.field_officer_production_rows_unchecked(r.organization_id, 30) fm;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_get_cohort_production(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.field_officer_get_cohort_production(uuid) TO authenticated;

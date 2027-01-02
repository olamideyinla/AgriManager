-- ── Migration 080: institution-wide sponsored-farmer performance rollup ────
-- InstitutionDashboardPage only ever listed entitlement status (which farm,
-- tier, active/pending) — no performance numbers anywhere institution-wide.
-- Mortality/outputs existed only per-farm (field officer's own view) and
-- per-cohort. This adds the "all our sponsored farmers" version.
--
-- Deliberately keeps the same access model as the cohort rollup
-- (field_officer_get_cohort_production, migration 077): a farm only shows up
-- if the CALLER personally holds an active field_officer_assignment for it.
-- Sponsorship alone still never implies data visibility — this is purely a
-- wider lens on the same consent-gated data, not a loosening of it. A member
-- with no assignments of their own sees an empty rollup, same as a cohort
-- with no accepted field officers.

CREATE OR REPLACE FUNCTION public.field_officer_get_institution_production(p_institution_id uuid)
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
  r RECORD;
BEGIN
  IF NOT public.is_institution_member(p_institution_id) THEN
    RAISE EXCEPTION 'Not a member of this institution';
  END IF;

  FOR r IN
    SELECT DISTINCT se.organization_id, o.name AS organization_name
    FROM public.sponsored_entitlements se
    JOIN public.organizations o ON o.id = se.organization_id
    JOIN public.field_officer_assignments fa
      ON fa.organization_id = se.organization_id
     AND fa.field_officer_user_id = auth.uid()
     AND fa.status = 'active'
    WHERE se.institution_id = p_institution_id
      AND se.status = 'active'
  LOOP
    INSERT INTO public.field_officer_access_log (organization_id, field_officer_user_id, institution_id, action)
    VALUES (r.organization_id, auth.uid(), p_institution_id, 'view_production');

    RETURN QUERY
    SELECT r.organization_id, r.organization_name,
           fm.enterprise_id, fm.enterprise_name, fm.enterprise_type,
           fm.initial_stock_count, fm.current_stock_count, fm.mortality_count, fm.mortality_pct,
           fm.output_label, fm.output_value, fm.output_unit
    FROM public.field_officer_production_rows_unchecked(r.organization_id, 30) fm;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_get_institution_production(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.field_officer_get_institution_production(uuid) TO authenticated;

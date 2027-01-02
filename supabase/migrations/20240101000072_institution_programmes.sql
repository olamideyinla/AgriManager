-- ── Migration 072: programme/cohort management ─────────────────────────────
-- Every sponsorship so far is a flat, ungrouped list. This lets an
-- institution organize sponsorships into programmes (e.g. "2027
-- Smallholder Rice Support") containing cohorts (e.g. "Cohort A — Q1
-- intake"), explicitly deferred from Phase 1 ("omit cohort_id for now...
-- add it later via ALTER TABLE"). Purely institution-internal organizational
-- data — no farmer-facing safety concern like the consent flow had, so
-- plain RLS-gated CRUD is enough; no SECURITY DEFINER RPC needed for these
-- two tables themselves.

CREATE TABLE IF NOT EXISTS public.institution_programmes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name           text NOT NULL,
  description    text,
  status         text NOT NULL DEFAULT 'active'
                   CHECK (status IN ('draft', 'active', 'completed', 'cancelled')),
  start_date     date,
  end_date       date,
  created_by     uuid REFERENCES auth.users(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- institution_id is denormalized here (also reachable via programme_id) so
-- every RLS policy below is a single-column check, not a join — same
-- pragmatic call as sponsor_institution_id on subscriptions in Phase 1.
CREATE TABLE IF NOT EXISTS public.institution_cohorts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id      uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  programme_id        uuid NOT NULL REFERENCES public.institution_programmes(id) ON DELETE CASCADE,
  name                text NOT NULL,
  description         text,
  status              text NOT NULL DEFAULT 'active'
                        CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
  target_farmer_count integer,
  start_date          date,
  end_date            date,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS institution_programmes_institution_idx ON public.institution_programmes(institution_id);
CREATE INDEX IF NOT EXISTS institution_cohorts_institution_idx    ON public.institution_cohorts(institution_id);
CREATE INDEX IF NOT EXISTS institution_cohorts_programme_idx      ON public.institution_cohorts(programme_id);

ALTER TABLE public.sponsored_entitlements
  ADD COLUMN IF NOT EXISTS cohort_id uuid REFERENCES public.institution_cohorts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS sponsored_entitlements_cohort_idx ON public.sponsored_entitlements(cohort_id);

-- ── RLS — same triad pattern as institution_users/sponsored_entitlements:
-- admin full access, members read-only, owners create/update (no delete —
-- programmes/cohorts are soft-retired via status, never hard-deleted,
-- consistent with how partner_agreements works). ──────────────────────────

ALTER TABLE public.institution_programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_cohorts    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_institution_programmes_all" ON public.institution_programmes;
CREATE POLICY "admin_institution_programmes_all" ON public.institution_programmes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_programmes" ON public.institution_programmes;
CREATE POLICY "institution_members_select_programmes" ON public.institution_programmes
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

DROP POLICY IF EXISTS "institution_owners_insert_programmes" ON public.institution_programmes;
CREATE POLICY "institution_owners_insert_programmes" ON public.institution_programmes
  FOR INSERT TO authenticated
  WITH CHECK (public.is_institution_owner(institution_id));

DROP POLICY IF EXISTS "institution_owners_update_programmes" ON public.institution_programmes;
CREATE POLICY "institution_owners_update_programmes" ON public.institution_programmes
  FOR UPDATE TO authenticated
  USING (public.is_institution_owner(institution_id))
  WITH CHECK (public.is_institution_owner(institution_id));

DROP POLICY IF EXISTS "admin_institution_cohorts_all" ON public.institution_cohorts;
CREATE POLICY "admin_institution_cohorts_all" ON public.institution_cohorts
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_cohorts" ON public.institution_cohorts;
CREATE POLICY "institution_members_select_cohorts" ON public.institution_cohorts
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

DROP POLICY IF EXISTS "institution_owners_insert_cohorts" ON public.institution_cohorts;
CREATE POLICY "institution_owners_insert_cohorts" ON public.institution_cohorts
  FOR INSERT TO authenticated
  WITH CHECK (public.is_institution_owner(institution_id));

DROP POLICY IF EXISTS "institution_owners_update_cohorts" ON public.institution_cohorts;
CREATE POLICY "institution_owners_update_cohorts" ON public.institution_cohorts
  FOR UPDATE TO authenticated
  USING (public.is_institution_owner(institution_id))
  WITH CHECK (public.is_institution_owner(institution_id));

-- ── request_sponsored_entitlement() gains an optional cohort assignment.
-- Adding a new IN parameter changes the signature, so the old 6-arg
-- version is dropped first rather than risking a second overload that
-- could make PostgREST's named-argument RPC resolution ambiguous. ─────────

DROP FUNCTION IF EXISTS public.request_sponsored_entitlement(uuid, uuid, text, timestamptz, text, boolean);

CREATE OR REPLACE FUNCTION public.request_sponsored_entitlement(
  p_institution_id uuid,
  p_organization_id uuid,
  p_tier text DEFAULT 'pro',
  p_expires_at timestamptz DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_force_active boolean DEFAULT false,
  p_cohort_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_admin boolean := public.is_admin();
  v_status text;
  v_id uuid;
BEGIN
  IF NOT (v_is_admin OR public.is_institution_owner(p_institution_id)) THEN
    RAISE EXCEPTION 'Not authorized to sponsor on behalf of this institution';
  END IF;

  IF p_cohort_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.institution_cohorts
    WHERE id = p_cohort_id AND institution_id = p_institution_id
  ) THEN
    RAISE EXCEPTION 'Cohort does not belong to this institution';
  END IF;

  -- Only an admin can skip farmer consent; an institution-initiated request
  -- always starts pending, no matter what it's called with.
  v_status := CASE WHEN p_force_active AND v_is_admin THEN 'active' ELSE 'pending_consent' END;

  INSERT INTO public.sponsored_entitlements (
    institution_id, organization_id, tier, status, expires_at, notes, created_by,
    invited_at, invite_expires_at, responded_at, cohort_id
  )
  VALUES (
    p_institution_id, p_organization_id, coalesce(p_tier, 'pro'), v_status, p_expires_at, p_notes, auth.uid(),
    now(), now() + interval '14 days',
    CASE WHEN v_status = 'active' THEN now() ELSE NULL END,
    p_cohort_id
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.request_sponsored_entitlement(uuid, uuid, text, timestamptz, text, boolean, uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.request_sponsored_entitlement(uuid, uuid, text, timestamptz, text, boolean, uuid) TO authenticated;

-- ── Migration 073: field-officer delegation ────────────────────────────────
-- Institutions can sponsor and organize farmers (Phases 1-3) but still can't
-- see anything about the farms they sponsor beyond billing metadata. Every
-- core farm-table RLS policy is built on organization_id = get_user_org_id()
-- with no alternate grant path at all — there is currently NO mechanism for
-- anyone outside a farm's own org to read any of that org's data. Rather
-- than rewriting RLS across dozens of farm tables, this adds ONE new,
-- narrow, fully-audited read path: a bounded "is this farm active" summary,
-- gated by an explicit consent-gated grant, exposed through a single
-- SECURITY DEFINER function — no existing RLS policy changes anywhere.
--
-- v1 scope, deliberately: read-only, bounded to location/production-unit
-- counts and active status. No raw records, no financials, no "assisted
-- entry on the farmer's behalf" (recorded_by is a loose TEXT with no
-- assisted-vs-direct attribution marker anywhere — a bigger, separate
-- piece of work). No "last activity date" either — there's no existing
-- server-side aggregation across the many per-sector daily-record tables,
-- and hand-rolling one here would create an ongoing maintenance coupling.

CREATE TABLE IF NOT EXISTS public.field_officer_assignments (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id     uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  field_officer_user_id uuid NOT NULL REFERENCES auth.users(id),
  organization_id    uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  status             text NOT NULL DEFAULT 'pending_consent'
                       CHECK (status IN ('pending_consent', 'active', 'declined', 'revoked')),
  invited_at         timestamptz NOT NULL DEFAULT now(),
  invite_expires_at  timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  responded_at       timestamptz,
  created_by         uuid REFERENCES auth.users(id),
  notes              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (field_officer_user_id, organization_id)
);

CREATE INDEX IF NOT EXISTS field_officer_assignments_institution_idx ON public.field_officer_assignments(institution_id);
CREATE INDEX IF NOT EXISTS field_officer_assignments_organization_idx ON public.field_officer_assignments(organization_id);
CREATE INDEX IF NOT EXISTS field_officer_assignments_officer_idx ON public.field_officer_assignments(field_officer_user_id);

-- Append-only — every successful field_officer_get_farm_summary() call
-- writes one row, so the farmer can always see who looked at their data
-- and when. Same shape as admin_audit_log: no UPDATE/DELETE policy at all.
CREATE TABLE IF NOT EXISTS public.field_officer_access_log (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id    uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  field_officer_user_id uuid NOT NULL REFERENCES auth.users(id),
  institution_id     uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  action             text NOT NULL DEFAULT 'view_summary',
  accessed_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS field_officer_access_log_organization_idx ON public.field_officer_access_log(organization_id);
CREATE INDEX IF NOT EXISTS field_officer_access_log_institution_idx ON public.field_officer_access_log(institution_id);

-- ── RLS ──────────────────────────────────────────────────────────────────

ALTER TABLE public.field_officer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_officer_access_log  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_field_officer_assignments_all" ON public.field_officer_assignments;
CREATE POLICY "admin_field_officer_assignments_all" ON public.field_officer_assignments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_assignments" ON public.field_officer_assignments;
CREATE POLICY "institution_members_select_assignments" ON public.field_officer_assignments
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

-- Farmers can see assignments made against their own org (needed for the
-- consent banner and the active-grants/revoke list).
DROP POLICY IF EXISTS "org_members_select_own_assignments" ON public.field_officer_assignments;
CREATE POLICY "org_members_select_own_assignments" ON public.field_officer_assignments
  FOR SELECT TO authenticated
  USING (organization_id = public.get_user_org_id());

-- No client INSERT/UPDATE policy — every write goes through the RPCs below.

DROP POLICY IF EXISTS "admin_field_officer_access_log_all" ON public.field_officer_access_log;
CREATE POLICY "admin_field_officer_access_log_all" ON public.field_officer_access_log
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "org_members_select_own_access_log" ON public.field_officer_access_log;
CREATE POLICY "org_members_select_own_access_log" ON public.field_officer_access_log
  FOR SELECT TO authenticated
  USING (organization_id = public.get_user_org_id());

DROP POLICY IF EXISTS "institution_members_select_access_log" ON public.field_officer_access_log;
CREATE POLICY "institution_members_select_access_log" ON public.field_officer_access_log
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

-- ── Assignment + consent RPCs (mirror request/accept/decline_sponsored_entitlement) ─

CREATE OR REPLACE FUNCTION public.request_field_officer_access(
  p_institution_id uuid,
  p_organization_id uuid,
  p_field_officer_user_id uuid,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF NOT public.is_institution_owner(p_institution_id) THEN
    RAISE EXCEPTION 'Only an institution owner can assign field officers';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.institution_users
    WHERE institution_id = p_institution_id AND user_id = p_field_officer_user_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'That user is not an active member of this institution';
  END IF;

  INSERT INTO public.field_officer_assignments (
    institution_id, organization_id, field_officer_user_id, notes, created_by
  )
  VALUES (
    p_institution_id, p_organization_id, p_field_officer_user_id, p_notes, auth.uid()
  )
  ON CONFLICT (field_officer_user_id, organization_id) DO UPDATE SET
    status = 'pending_consent',
    institution_id = EXCLUDED.institution_id,
    invited_at = now(),
    invite_expires_at = now() + interval '14 days',
    responded_at = NULL,
    notes = EXCLUDED.notes,
    updated_at = now()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.request_field_officer_access(uuid, uuid, uuid, text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.request_field_officer_access(uuid, uuid, uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.accept_field_officer_access(p_assignment_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org uuid;
BEGIN
  SELECT organization_id INTO v_org
  FROM public.field_officer_assignments
  WHERE id = p_assignment_id AND status = 'pending_consent' AND invite_expires_at > now();

  IF v_org IS NULL THEN
    RAISE EXCEPTION 'This field officer request is no longer available';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.app_users
    WHERE id = auth.uid() AND organization_id = v_org AND role = 'owner' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Only the organization owner can respond to this request';
  END IF;

  UPDATE public.field_officer_assignments
  SET status = 'active', responded_at = now(), updated_at = now()
  WHERE id = p_assignment_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_field_officer_access(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.accept_field_officer_access(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.decline_field_officer_access(p_assignment_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org uuid;
BEGIN
  SELECT organization_id INTO v_org
  FROM public.field_officer_assignments
  WHERE id = p_assignment_id AND status = 'pending_consent' AND invite_expires_at > now();

  IF v_org IS NULL THEN
    RAISE EXCEPTION 'This field officer request is no longer available';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.app_users
    WHERE id = auth.uid() AND organization_id = v_org AND role = 'owner' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Only the organization owner can respond to this request';
  END IF;

  UPDATE public.field_officer_assignments
  SET status = 'declined', responded_at = now(), updated_at = now()
  WHERE id = p_assignment_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.decline_field_officer_access(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.decline_field_officer_access(uuid) TO authenticated;

-- Revocable any time by the farmer owner, the institution owner, or admin —
-- not just at the initial consent step.
CREATE OR REPLACE FUNCTION public.revoke_field_officer_access(p_assignment_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org uuid;
  v_institution_id uuid;
BEGIN
  SELECT organization_id, institution_id INTO v_org, v_institution_id
  FROM public.field_officer_assignments
  WHERE id = p_assignment_id AND status = 'active';

  IF v_org IS NULL THEN
    RAISE EXCEPTION 'This assignment is not active';
  END IF;

  IF NOT (
    public.is_admin()
    OR public.is_institution_owner(v_institution_id)
    OR EXISTS (
      SELECT 1 FROM public.app_users
      WHERE id = auth.uid() AND organization_id = v_org AND role = 'owner' AND is_active = true
    )
  ) THEN
    RAISE EXCEPTION 'Not authorized to revoke this assignment';
  END IF;

  UPDATE public.field_officer_assignments
  SET status = 'revoked', updated_at = now()
  WHERE id = p_assignment_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.revoke_field_officer_access(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.revoke_field_officer_access(uuid) TO authenticated;

-- ── The one new cross-tenant read path. Bounded: org name/country, active
-- location/production-unit counts only. No existing RLS touched — this is
-- the only place field-officer-facing code reads farm tables at all. ─────

CREATE OR REPLACE FUNCTION public.field_officer_get_farm_summary(p_organization_id uuid)
RETURNS TABLE (
  organization_name      text,
  organization_country   text,
  active_location_count  integer,
  active_unit_count      integer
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

  INSERT INTO public.field_officer_access_log (organization_id, field_officer_user_id, institution_id)
  VALUES (p_organization_id, auth.uid(), v_assignment.institution_id);

  RETURN QUERY
  SELECT
    o.name,
    o.country,
    (SELECT count(*)::integer FROM public.farm_locations fl
      WHERE fl.organization_id = o.id AND fl.status = 'active'),
    (SELECT count(*)::integer FROM public.enterprise_instances ei
      JOIN public.infrastructures inf ON inf.id = ei.infrastructure_id
      JOIN public.farm_locations fl2  ON fl2.id = inf.farm_location_id
      WHERE fl2.organization_id = o.id AND ei.status = 'active')
  FROM public.organizations o
  WHERE o.id = p_organization_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.field_officer_get_farm_summary(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.field_officer_get_farm_summary(uuid) TO authenticated;

-- ── Pre-existing gap fix: organizations.org_select only ever allowed
-- id = get_user_org_id() (plus is_admin()) — institution members had NO
-- read path to an org's name at all, so every `.select('*, organizations
-- (name))` embed used by the institution portal since Phase 1 (entitlement
-- lists, programme/cohort detail) has been silently returning null and
-- falling back to placeholder text. Needed for real here too — assigning a
-- field officer requires picking the sponsored farmer by name, not a raw
-- uuid. Scoped tightly: only orgs the institution actually sponsors. ──────

DROP POLICY IF EXISTS "institution_members_select_sponsored_orgs" ON public.organizations;
CREATE POLICY "institution_members_select_sponsored_orgs" ON public.organizations
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.sponsored_entitlements se
      WHERE se.organization_id = organizations.id
        AND public.is_institution_member(se.institution_id)
    )
  );

-- ── Let an institution member list their own institution's staff with
-- email/name (mirrors admin_list_institution_users' auth.users join, but
-- gated by institution membership instead of is_admin() — needed for the
-- field-officer picker, since institution_users alone has no email/name) ─

CREATE OR REPLACE FUNCTION public.institution_list_own_users(p_institution_id uuid)
RETURNS TABLE (
  id         uuid,
  user_id    uuid,
  email      text,
  full_name  text,
  role       text,
  is_active  boolean,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    iu.id,
    iu.user_id,
    u.email::text,
    coalesce(u.raw_user_meta_data->>'full_name', u.email::text) AS full_name,
    iu.role,
    iu.is_active,
    iu.created_at
  FROM public.institution_users iu
  JOIN auth.users u ON u.id = iu.user_id
  WHERE iu.institution_id = p_institution_id
    AND public.is_institution_member(p_institution_id)
  ORDER BY iu.created_at ASC;
$$;

REVOKE EXECUTE ON FUNCTION public.institution_list_own_users(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.institution_list_own_users(uuid) TO authenticated;

-- ── Let a farmer see their own org's field-officer requests/grants with the
-- institution and officer names resolved server-side — avoids needing any
-- new client-side RLS grant on institutions/auth.users for this. ─────────

CREATE OR REPLACE FUNCTION public.list_my_field_officer_assignments()
RETURNS TABLE (
  id                 uuid,
  status             text,
  invited_at         timestamptz,
  invite_expires_at  timestamptz,
  notes              text,
  institution_name   text,
  field_officer_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    fa.id, fa.status, fa.invited_at, fa.invite_expires_at, fa.notes,
    i.name AS institution_name,
    coalesce(u.raw_user_meta_data->>'full_name', u.email::text) AS field_officer_name
  FROM public.field_officer_assignments fa
  JOIN public.institutions i ON i.id = fa.institution_id
  JOIN auth.users u ON u.id = fa.field_officer_user_id
  WHERE fa.organization_id = public.get_user_org_id()
  ORDER BY fa.created_at DESC;
$$;

REVOKE EXECUTE ON FUNCTION public.list_my_field_officer_assignments() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.list_my_field_officer_assignments() TO authenticated;

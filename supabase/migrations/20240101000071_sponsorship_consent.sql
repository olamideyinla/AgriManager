-- ── Migration 071: farmer consent for sponsorships ─────────────────────────
-- Migration 069 shipped institution-sponsored entitlements admin-assisted
-- only: an admin looked up a farmer's org by owner email and the entitlement
-- activated IMMEDIATELY via trg_sync_sponsorship_to_subscription — the
-- farmer was never asked. This closes that gap: a sponsorship only reaches
-- status='active' (and therefore only touches subscriptions, via the
-- existing trigger — unchanged here) after the farmer's real owner
-- explicitly accepts it from their own app.
--
-- This also lets an institution owner initiate a sponsorship directly
-- (the original spec's intent), because farmer consent is now the safety
-- check — admin-in-the-loop no longer has to be.

ALTER TABLE public.sponsored_entitlements DROP CONSTRAINT IF EXISTS sponsored_entitlements_status_check;
ALTER TABLE public.sponsored_entitlements ADD CONSTRAINT sponsored_entitlements_status_check
  CHECK (status IN ('pending_consent', 'active', 'expired', 'cancelled', 'suspended', 'declined'));

ALTER TABLE public.sponsored_entitlements ALTER COLUMN status SET DEFAULT 'pending_consent';

ALTER TABLE public.sponsored_entitlements
  ADD COLUMN IF NOT EXISTS invited_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS invite_expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  ADD COLUMN IF NOT EXISTS responded_at timestamptz;

-- ── Farmers can now see their own org's entitlements (previously only
-- is_admin() and institution members could) ────────────────────────────────

DROP POLICY IF EXISTS "org_members_select_own_entitlements" ON public.sponsored_entitlements;
CREATE POLICY "org_members_select_own_entitlements" ON public.sponsored_entitlements
  FOR SELECT TO authenticated
  USING (organization_id = public.get_user_org_id());

-- ── Extend the owner-email lookup to institution owners too (previously
-- is_admin()-only) — still only ever returns an opaque org id ─────────────

CREATE OR REPLACE FUNCTION public.lookup_organization_id_by_owner_email(p_email text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT organization_id FROM public.app_users
  WHERE email = p_email AND role = 'owner' AND is_active = true
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.institution_users
        WHERE user_id = auth.uid() AND role = 'owner' AND is_active = true
      )
    )
  LIMIT 1;
$$;

-- ── Create a pending (or, admin-only, forced-active) entitlement. The only
-- write path for new entitlements from here on — both AdminInstitutionDetailPage
-- and the institution portal's "Invite a Farmer" call this instead of a raw
-- insert, so the one authorization-sensitive check lives in one place. ─────

CREATE OR REPLACE FUNCTION public.request_sponsored_entitlement(
  p_institution_id uuid,
  p_organization_id uuid,
  p_tier text DEFAULT 'pro',
  p_expires_at timestamptz DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_force_active boolean DEFAULT false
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

  -- Only an admin can skip farmer consent; an institution-initiated request
  -- always starts pending, no matter what it's called with.
  v_status := CASE WHEN p_force_active AND v_is_admin THEN 'active' ELSE 'pending_consent' END;

  INSERT INTO public.sponsored_entitlements (
    institution_id, organization_id, tier, status, expires_at, notes, created_by,
    invited_at, invite_expires_at, responded_at
  )
  VALUES (
    p_institution_id, p_organization_id, coalesce(p_tier, 'pro'), v_status, p_expires_at, p_notes, auth.uid(),
    now(), now() + interval '14 days',
    CASE WHEN v_status = 'active' THEN now() ELSE NULL END
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.request_sponsored_entitlement(uuid, uuid, text, timestamptz, text, boolean) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.request_sponsored_entitlement(uuid, uuid, text, timestamptz, text, boolean) TO authenticated;

-- ── Farmer response. Both check the caller is the REAL owner of the
-- entitlement's org (via app_users), not the institution side. ────────────

CREATE OR REPLACE FUNCTION public.accept_sponsored_entitlement(p_entitlement_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org uuid;
BEGIN
  SELECT organization_id INTO v_org
  FROM public.sponsored_entitlements
  WHERE id = p_entitlement_id AND status = 'pending_consent' AND invite_expires_at > now();

  IF v_org IS NULL THEN
    RAISE EXCEPTION 'This sponsorship invite is no longer available';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.app_users
    WHERE id = auth.uid() AND organization_id = v_org AND role = 'owner' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Only the organization owner can respond to this invite';
  END IF;

  UPDATE public.sponsored_entitlements
  SET status = 'active', responded_at = now(), updated_at = now()
  WHERE id = p_entitlement_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_sponsored_entitlement(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.accept_sponsored_entitlement(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.decline_sponsored_entitlement(p_entitlement_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org uuid;
BEGIN
  SELECT organization_id INTO v_org
  FROM public.sponsored_entitlements
  WHERE id = p_entitlement_id AND status = 'pending_consent' AND invite_expires_at > now();

  IF v_org IS NULL THEN
    RAISE EXCEPTION 'This sponsorship invite is no longer available';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.app_users
    WHERE id = auth.uid() AND organization_id = v_org AND role = 'owner' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Only the organization owner can respond to this invite';
  END IF;

  UPDATE public.sponsored_entitlements
  SET status = 'declined', responded_at = now(), updated_at = now()
  WHERE id = p_entitlement_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.decline_sponsored_entitlement(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.decline_sponsored_entitlement(uuid) TO authenticated;

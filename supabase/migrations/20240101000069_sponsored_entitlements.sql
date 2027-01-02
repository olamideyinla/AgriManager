-- ── Migration 069: Sponsored entitlements + activation bridge ──────────────
-- sponsored_entitlements is a separate, full-history table (not columns on
-- subscriptions) — subscriptions.organization_id is UNIQUE and has been
-- write-locked to service-role/SECURITY DEFINER only since migration 051
-- (closed a real $0 self-upgrade hole). A SECURITY DEFINER trigger function
-- is the only thing allowed to turn a sponsorship into an active
-- subscription, mirroring the record_partner_referral bypass precedent.
-- subscriptions gets two nullable denormalized pointer columns purely for
-- fast display on the farmer's billing page; sponsored_entitlements stays
-- the source of truth.
--
-- v1 scope: entitlements are created/cancelled by the is_admin() superadmin
-- only (no farmer consent/invite flow yet — that is a later phase). The
-- sync logic never overrides an independently-paid, currently active
-- subscription, and only reverts tier to 'free' on an ended entitlement if
-- that subscription is the one the entitlement itself activated.

CREATE TABLE IF NOT EXISTS public.sponsored_entitlements (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id  uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  tier            text NOT NULL DEFAULT 'pro' CHECK (tier IN ('pro', 'x')),
  status          text NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'expired', 'cancelled', 'suspended')),
  starts_at       timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz,
  created_by      uuid REFERENCES auth.users(id),
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sponsored_entitlements_institution_idx ON public.sponsored_entitlements(institution_id);
CREATE INDEX IF NOT EXISTS sponsored_entitlements_organization_idx ON public.sponsored_entitlements(organization_id);

ALTER TABLE public.sponsored_entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_sponsored_entitlements_all" ON public.sponsored_entitlements;
CREATE POLICY "admin_sponsored_entitlements_all" ON public.sponsored_entitlements
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_entitlements" ON public.sponsored_entitlements;
CREATE POLICY "institution_members_select_entitlements" ON public.sponsored_entitlements
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

-- ── Denormalized pointer columns on subscriptions (display only) ──────────

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS sponsor_institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sponsored_entitlement_id uuid REFERENCES public.sponsored_entitlements(id) ON DELETE SET NULL;

-- ── Minimal-disclosure lookup so an admin can tie an entitlement to an
-- existing farmer org by the owner's email without querying app_users
-- directly from the client ─────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.lookup_organization_id_by_owner_email(p_email text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT organization_id FROM public.app_users
  WHERE email = p_email AND role = 'owner' AND is_active = true AND public.is_admin()
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.lookup_organization_id_by_owner_email(text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.lookup_organization_id_by_owner_email(text) TO authenticated;

-- ── Activation bridge: sponsored_entitlements -> subscriptions ────────────

CREATE OR REPLACE FUNCTION public.sync_sponsorship_to_subscription(p_entitlement_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ent public.sponsored_entitlements%ROWTYPE;
  v_sub public.subscriptions%ROWTYPE;
  v_found boolean;
BEGIN
  SELECT * INTO v_ent FROM public.sponsored_entitlements WHERE id = p_entitlement_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE organization_id = v_ent.organization_id;
  v_found := FOUND;

  IF v_ent.status = 'active' THEN
    -- Never fight an independently-paid, currently active subscription.
    IF v_found
       AND v_sub.paystack_reference IS NOT NULL
       AND v_sub.status = 'active'
       AND (v_sub.expires_at IS NULL OR v_sub.expires_at > now())
       AND v_sub.sponsor_institution_id IS NULL
    THEN
      RETURN;
    END IF;

    INSERT INTO public.subscriptions (
      organization_id, tier, status, expires_at,
      sponsor_institution_id, sponsored_entitlement_id
    )
    VALUES (
      v_ent.organization_id, v_ent.tier, 'active', v_ent.expires_at,
      v_ent.institution_id, v_ent.id
    )
    ON CONFLICT (organization_id) DO UPDATE SET
      tier                     = EXCLUDED.tier,
      status                   = 'active',
      expires_at               = EXCLUDED.expires_at,
      sponsor_institution_id   = EXCLUDED.sponsor_institution_id,
      sponsored_entitlement_id = EXCLUDED.sponsored_entitlement_id,
      updated_at                = now();
  ELSE
    -- Entitlement ended: only revert a subscription that THIS entitlement
    -- activated, never an independently-paid one.
    IF v_found AND v_sub.sponsored_entitlement_id = v_ent.id THEN
      UPDATE public.subscriptions
      SET tier                     = 'free',
          status                   = 'expired',
          sponsor_institution_id   = NULL,
          sponsored_entitlement_id = NULL,
          updated_at               = now()
      WHERE organization_id = v_ent.organization_id;
    END IF;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_sponsorship_to_subscription(uuid) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.trg_sync_sponsorship_to_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.sync_sponsorship_to_subscription(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sponsored_entitlements_sync ON public.sponsored_entitlements;
CREATE TRIGGER sponsored_entitlements_sync
  AFTER INSERT OR UPDATE ON public.sponsored_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.trg_sync_sponsorship_to_subscription();

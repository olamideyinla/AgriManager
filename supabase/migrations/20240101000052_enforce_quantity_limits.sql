-- ── Migration 052: server-side enforcement of free-tier quantity limits ────────
-- maxEnterprises(3)/maxLocations(1)/maxUsers(1) were only enforced client-side
-- (hidden buttons, Step3CurrentStock cap) - a technically savvy user could
-- still exceed them by calling Supabase directly. This closes that gap with a
-- BEFORE INSERT trigger per table, mirroring src/core/config/tiers.ts's
-- TIERS.{free,pro,x}.limits exactly. INSERT-only: there's no "undelete" UI
-- feature in this app, so UPDATE isn't a real bypass vector worth covering.
-- Counts filter deleted_at IS NULL to match what the client actually displays
-- (tombstoned rows are pulled OUT of the client's local IndexedDB entirely -
-- see sync-reliability-program notes - so an un-filtered server count would
-- overcount vs. what the user sees and block them incorrectly after a
-- delete+recreate). app_users count does NOT filter is_active, matching
-- TeamPage.tsx's existing client-side count exactly.
-- Apply via the Supabase dashboard SQL editor.

-- Resolve the effective tier for an org: 'free' if no subscription row, not
-- active, or past expiry. Deliberately conservative (no grace-period nuance
-- like the client's advisory subscription-checker.ts has) - this is a hard
-- backend safety net, not a UX display.
CREATE OR REPLACE FUNCTION public.get_org_tier(p_org_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tier text;
  v_status text;
  v_expires timestamptz;
BEGIN
  SELECT tier, status, expires_at INTO v_tier, v_status, v_expires
  FROM public.subscriptions WHERE organization_id = p_org_id;

  IF v_tier IS NULL THEN RETURN 'free'; END IF;
  IF v_status IS DISTINCT FROM 'active' THEN RETURN 'free'; END IF;
  IF v_expires IS NOT NULL AND v_expires < now() THEN RETURN 'free'; END IF;
  RETURN v_tier;
END;
$$;

-- Mirrors TIERS.{tier}.limits.{maxEnterprises,maxLocations,maxUsers} in
-- src/core/config/tiers.ts. -1 means unlimited.
CREATE OR REPLACE FUNCTION public.tier_limit(p_tier text, p_resource text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_resource
    WHEN 'enterprises' THEN CASE p_tier WHEN 'free' THEN 3 WHEN 'pro' THEN 10 ELSE -1 END
    WHEN 'locations'   THEN CASE p_tier WHEN 'free' THEN 1 WHEN 'pro' THEN 3  ELSE -1 END
    WHEN 'users'       THEN CASE p_tier WHEN 'free' THEN 1 WHEN 'pro' THEN 10 ELSE -1 END
  END;
$$;

-- ── enterprise_instances (production units) ────────────────────────────────────

CREATE OR REPLACE FUNCTION public.enforce_enterprise_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org_id uuid;
  v_tier text;
  v_limit integer;
  v_count integer;
BEGIN
  SELECT fl.organization_id INTO v_org_id
  FROM infrastructures i JOIN farm_locations fl ON fl.id = i.farm_location_id
  WHERE i.id = NEW.infrastructure_id;

  IF v_org_id IS NULL THEN RETURN NEW; END IF;

  v_tier := public.get_org_tier(v_org_id);
  v_limit := public.tier_limit(v_tier, 'enterprises');
  IF v_limit = -1 THEN RETURN NEW; END IF;

  SELECT count(*) INTO v_count
  FROM enterprise_instances ei
  JOIN infrastructures i2 ON i2.id = ei.infrastructure_id
  JOIN farm_locations fl2 ON fl2.id = i2.farm_location_id
  WHERE fl2.organization_id = v_org_id AND ei.deleted_at IS NULL;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Your % plan allows up to % production units. Upgrade to add more.', v_tier, v_limit
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_enterprise_limit ON public.enterprise_instances;
CREATE TRIGGER trg_enforce_enterprise_limit
  BEFORE INSERT ON public.enterprise_instances
  FOR EACH ROW EXECUTE FUNCTION public.enforce_enterprise_limit();

-- ── farm_locations ──────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.enforce_location_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tier text;
  v_limit integer;
  v_count integer;
BEGIN
  v_tier := public.get_org_tier(NEW.organization_id);
  v_limit := public.tier_limit(v_tier, 'locations');
  IF v_limit = -1 THEN RETURN NEW; END IF;

  SELECT count(*) INTO v_count
  FROM farm_locations
  WHERE organization_id = NEW.organization_id AND deleted_at IS NULL;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Your % plan allows up to % farm location(s). Upgrade to add more.', v_tier, v_limit
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_location_limit ON public.farm_locations;
CREATE TRIGGER trg_enforce_location_limit
  BEFORE INSERT ON public.farm_locations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_location_limit();

-- ── app_users (team members) ─────────────────────────────────────────────────────
-- Owners are exempt (an org's first/owner row must always be insertable, e.g.
-- during bootstrap) - only additional invited members are gated.

CREATE OR REPLACE FUNCTION public.enforce_user_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tier text;
  v_limit integer;
  v_count integer;
BEGIN
  IF NEW.role = 'owner' THEN RETURN NEW; END IF;

  v_tier := public.get_org_tier(NEW.organization_id);
  v_limit := public.tier_limit(v_tier, 'users');
  IF v_limit = -1 THEN RETURN NEW; END IF;

  SELECT count(*) INTO v_count
  FROM app_users
  WHERE organization_id = NEW.organization_id AND deleted_at IS NULL;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Your % plan allows up to % team member(s). Upgrade to invite more.', v_tier, v_limit
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_user_limit ON public.app_users;
CREATE TRIGGER trg_enforce_user_limit
  BEFORE INSERT ON public.app_users
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_limit();

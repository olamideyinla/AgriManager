-- ── Migration 054: fix false-positive limit block on upsert-as-update ──────────
-- Migration 052's BEFORE INSERT triggers correctly block genuinely new rows
-- beyond a tier's limit, but the sync engine pushes every record via
-- `.upsert(payload, { onConflict: 'id' })` (INSERT ... ON CONFLICT DO UPDATE).
-- Postgres fires BEFORE INSERT ROW triggers for every row of such a statement
-- BEFORE it evaluates the ON CONFLICT clause - even when the row's id already
-- exists and the statement will resolve to an UPDATE, not an insert. Caught in
-- prod: an org sitting exactly at its free-tier location limit (1/1) had every
-- routine resync of its one EXISTING farm_location blocked as if it were a new
-- 2nd location, permanently stuck with "Upgrade to add more" + records chained
-- behind it (see sync-reliability-program).
--
-- Fix: each trigger now exits early (no limit check) when a row with NEW.id
-- already exists - that's an update-via-upsert, not a new resource, so it was
-- already counted when it was first created.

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
  IF EXISTS (SELECT 1 FROM enterprise_instances WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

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
  IF EXISTS (SELECT 1 FROM farm_locations WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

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

  IF EXISTS (SELECT 1 FROM app_users WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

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

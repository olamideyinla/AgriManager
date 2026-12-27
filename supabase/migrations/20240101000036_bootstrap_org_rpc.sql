-- ── Migration 034: secure server-side org + owner bootstrap ─────────────────────
--
-- Problem this solves: the owner's own `app_users` row cannot be created by the
-- client via RLS. `users_insert` (002) requires
--   organization_id = get_user_org_id() AND get_user_role() = 'owner'
-- but a brand-new user has no app_users row yet, so get_user_org_id() is NULL
-- and the check fails (42501). A permissive self-insert policy would be unsafe:
-- a user could insert a row pointing at someone else's organization_id and gain
-- access (takeover), and a self-referential app_users policy risks the RLS
-- recursion already patched in 018/027.
--
-- Solution: a SECURITY DEFINER function that creates the organization and the
-- caller's owner profile in one controlled, auditable operation. Being DEFINER
-- it bypasses RLS for just this bootstrap, with explicit guards:
--   * must be authenticated,
--   * idempotent — if the caller already has a profile, return its org,
--   * anti-takeover — refuse to attach the caller to an org that already has
--     any members.
--
-- The client passes the org id it generated locally (UUID) so local and server
-- rows match for subsequent sync.

CREATE OR REPLACE FUNCTION public.create_organization_for_owner(
  p_org_id              UUID,
  p_org_name            TEXT,
  p_country             TEXT,
  p_currency            TEXT,
  p_default_unit_system TEXT,
  p_user_email          TEXT,
  p_user_full_name      TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid      UUID := auth.uid();
  v_existing UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Idempotent: caller already bootstrapped → return their existing org.
  SELECT organization_id INTO v_existing FROM public.app_users WHERE id = v_uid;
  IF v_existing IS NOT NULL THEN
    RETURN v_existing;
  END IF;

  -- Anti-takeover: never attach the caller to an org that already has members.
  IF EXISTS (SELECT 1 FROM public.app_users WHERE organization_id = p_org_id) THEN
    RAISE EXCEPTION 'Organization already has members';
  END IF;

  INSERT INTO public.organizations (id, name, country, currency, default_unit_system)
  VALUES (
    p_org_id,
    p_org_name,
    p_country,
    COALESCE(NULLIF(p_currency, ''), 'USD'),
    COALESCE(NULLIF(p_default_unit_system, ''), 'metric')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.app_users (id, organization_id, email, full_name, role, is_active)
  VALUES (
    v_uid,
    p_org_id,
    p_user_email,
    COALESCE(NULLIF(p_user_full_name, ''), 'Owner'),
    'owner',
    TRUE
  );

  RETURN p_org_id;
END;
$$;

-- Only signed-in users may call it; never anon/public.
REVOKE ALL ON FUNCTION public.create_organization_for_owner(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_organization_for_owner(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_organization_for_owner(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

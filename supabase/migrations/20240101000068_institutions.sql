-- ── Migration 068: Institutional accounts (tenant model) ───────────────────
-- Foundation for AgriManagerX Institutional, Phase 1: institutions are a
-- second, independent tenant type alongside organizations — an NGO/agency
-- that sponsors farmer Pro licences, not a farm. Deliberately minimal for
-- v1: role is just owner/staff (richer programme/field-officer roles wait
-- for that later phase), sign-up is invite-only (institution_invites mirrors
-- team_invites exactly), and there is no public self-registration yet.

CREATE TABLE IF NOT EXISTS public.institutions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                text NOT NULL,
  category            text,
  country             text,
  website             text,
  contact_name        text,
  contact_email       text,
  contact_phone       text,
  verification_status text NOT NULL DEFAULT 'pending'
                        CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  account_status      text NOT NULL DEFAULT 'active'
                        CHECK (account_status IN ('active', 'suspended')),
  created_by          uuid REFERENCES auth.users(id),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.institution_users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role           text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'staff')),
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.institution_invites (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code    varchar(10) NOT NULL UNIQUE,
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  role           text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'staff')),
  email          text,
  created_by     uuid REFERENCES auth.users(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  redeemed_at    timestamptz,
  redeemed_by    uuid REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS institution_users_institution_idx ON public.institution_users(institution_id);
CREATE INDEX IF NOT EXISTS institution_users_user_idx        ON public.institution_users(user_id);
CREATE INDEX IF NOT EXISTS institution_invites_institution_idx ON public.institution_invites(institution_id);

-- ── RLS helper functions (mirrors get_user_org_id()'s pattern) ─────────────

CREATE OR REPLACE FUNCTION public.is_institution_member(inst_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.institution_users
    WHERE institution_id = inst_id AND user_id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_institution_owner(inst_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.institution_users
    WHERE institution_id = inst_id AND user_id = auth.uid() AND is_active = true AND role = 'owner'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_institution_member(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.is_institution_member(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_institution_owner(uuid)  FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.is_institution_owner(uuid)  TO authenticated;

-- ── RLS ──────────────────────────────────────────────────────────────────

ALTER TABLE public.institutions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_users  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_institutions_all" ON public.institutions;
CREATE POLICY "admin_institutions_all" ON public.institutions
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_own" ON public.institutions;
CREATE POLICY "institution_members_select_own" ON public.institutions
  FOR SELECT TO authenticated
  USING (public.is_institution_member(id));

DROP POLICY IF EXISTS "admin_institution_users_all" ON public.institution_users;
CREATE POLICY "admin_institution_users_all" ON public.institution_users
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_users_select_own" ON public.institution_users;
CREATE POLICY "institution_users_select_own" ON public.institution_users
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

DROP POLICY IF EXISTS "institution_owners_manage_users" ON public.institution_users;
CREATE POLICY "institution_owners_manage_users" ON public.institution_users
  FOR UPDATE TO authenticated
  USING (public.is_institution_owner(institution_id))
  WITH CHECK (public.is_institution_owner(institution_id));

DROP POLICY IF EXISTS "admin_institution_invites_all" ON public.institution_invites;
CREATE POLICY "admin_institution_invites_all" ON public.institution_invites
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Owners create/view their own institution's invites
DROP POLICY IF EXISTS "institution_owners_create_invites" ON public.institution_invites;
CREATE POLICY "institution_owners_create_invites" ON public.institution_invites
  FOR INSERT TO authenticated
  WITH CHECK (public.is_institution_owner(institution_id));

DROP POLICY IF EXISTS "institution_owners_select_invites" ON public.institution_invites;
CREATE POLICY "institution_owners_select_invites" ON public.institution_invites
  FOR SELECT TO authenticated
  USING (public.is_institution_owner(institution_id));

-- Anon/authenticated can look up an unredeemed invite by code (needed before
-- the invitee has a session, to show which institution/role they're joining)
-- — mirrors team_invites' invite_select carve-out. Redemption itself goes
-- through redeem_institution_invite() below, not a direct client UPDATE, so
-- the institution_users row and the invite's redeemed_at always move
-- together with the correct role.
DROP POLICY IF EXISTS "institution_invite_select_unredeemed" ON public.institution_invites;
CREATE POLICY "institution_invite_select_unredeemed" ON public.institution_invites
  FOR SELECT TO anon, authenticated
  USING (redeemed_at IS NULL AND expires_at > now());

-- ── Invite redemption (atomic: creates institution_users row + marks the
-- invite redeemed in one transaction, using the invite's own role — a
-- direct client INSERT into institution_users could otherwise let an
-- invited 'staff' member grant themselves 'owner') ─────────────────────────

CREATE OR REPLACE FUNCTION public.redeem_institution_invite(p_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invite public.institution_invites%ROWTYPE;
BEGIN
  SELECT * INTO v_invite FROM public.institution_invites
  WHERE invite_code = p_code AND redeemed_at IS NULL AND expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invite code is invalid or expired';
  END IF;

  INSERT INTO public.institution_users (institution_id, user_id, role)
  VALUES (v_invite.institution_id, auth.uid(), v_invite.role)
  ON CONFLICT (institution_id, user_id) DO UPDATE SET is_active = true, role = EXCLUDED.role;

  UPDATE public.institution_invites
  SET redeemed_at = now(), redeemed_by = auth.uid()
  WHERE id = v_invite.id;

  RETURN v_invite.institution_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.redeem_institution_invite(text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.redeem_institution_invite(text) TO authenticated;

-- ── Admin helper: list an institution's staff with email/name (mirrors
-- admin_list_registered_users' auth.users join pattern) ────────────────────

CREATE OR REPLACE FUNCTION public.admin_list_institution_users(p_institution_id uuid)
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
    AND public.is_admin()
  ORDER BY iu.created_at ASC;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_list_institution_users(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.admin_list_institution_users(uuid) TO authenticated;

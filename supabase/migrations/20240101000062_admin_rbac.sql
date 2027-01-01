-- ── Migration 062: Admin RBAC foundation ────────────────────────────────────
-- Admin access has been a single hardcoded email check (auth.email() =
-- 'olamide.eyinla@gmail.com') baked into 9 RLS policies and 3 SECURITY
-- DEFINER functions. Replaces it with a real admin_users table + is_admin()
-- function. Purely additive/mechanical: the current admin is seeded as the
-- first row, and every policy/function's actual row-visibility behavior is
-- unchanged — only the check itself moves from a string literal to a table
-- lookup, so no existing admin's access changes.

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role       text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_admin(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = uid);
$$;

GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;

INSERT INTO public.admin_users (user_id, role)
SELECT id, 'owner' FROM auth.users WHERE email = 'olamide.eyinla@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_users_select_admins" ON public.admin_users;
CREATE POLICY "admin_users_select_admins" ON public.admin_users
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- ── Replace the 9 hardcoded-email RLS policies ──────────────────────────────

ALTER POLICY "admin select app_users" ON public.app_users
  USING (public.is_admin());

ALTER POLICY "admin select organizations" ON public.organizations
  USING (public.is_admin());

ALTER POLICY "admin_partners_all" ON public.partners
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER POLICY "admin_partner_referrals_all" ON public.partner_referrals
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER POLICY "admin_partner_commissions_all" ON public.partner_commissions
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER POLICY "admin_partner_payouts_all" ON public.partner_payouts
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER POLICY "admin_user_referrals_all" ON public.user_referrals
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER POLICY "admin_user_referral_commissions_all" ON public.user_referral_commissions
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER POLICY "admin_user_referral_payouts_all" ON public.user_referral_payouts
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ── Replace the 3 hardcoded-email SECURITY DEFINER functions ────────────────

CREATE OR REPLACE FUNCTION public.admin_list_registered_users()
RETURNS TABLE (
  id                uuid,
  email             text,
  phone             text,
  full_name         text,
  created_at        timestamptz,
  last_sign_in_at   timestamptz,
  has_profile       boolean,
  role              text,
  is_active         boolean,
  organization_id   uuid,
  organization_name text,
  country           text,
  enterprises_count integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    u.id,
    u.email::text,
    coalesce(a.phone, u.phone::text)                             AS phone,
    coalesce(a.full_name, u.raw_user_meta_data->>'full_name')    AS full_name,
    u.created_at,
    u.last_sign_in_at,
    (a.id IS NOT NULL)                                           AS has_profile,
    a.role::text,
    a.is_active,
    a.organization_id,
    o.name                                                      AS organization_name,
    o.country,
    coalesce((
      SELECT count(*)::integer
      FROM public.enterprise_instances ei
      JOIN public.infrastructures inf ON inf.id  = ei.infrastructure_id
      JOIN public.farm_locations fl   ON fl.id   = inf.farm_location_id
      WHERE fl.organization_id = a.organization_id
    ), 0)                                                       AS enterprises_count
  FROM auth.users u
  LEFT JOIN public.app_users a      ON a.id = u.id
  LEFT JOIN public.organizations o  ON o.id = a.organization_id
  WHERE public.is_admin()
  ORDER BY u.created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_registered_users() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_sync_health()
RETURNS TABLE (
  user_id             uuid,
  email               text,
  full_name           text,
  organization_name   text,
  last_sync_at        timestamptz,
  pending_count       integer,
  problem_count       integer,
  last_problem_reason text,
  last_problem_table  text,
  notified_at         timestamptz,
  updated_at          timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    sh.user_id,
    u.email::text,
    coalesce(sh.full_name, u.raw_user_meta_data->>'full_name') AS full_name,
    o.name                                                     AS organization_name,
    sh.last_sync_at,
    sh.pending_count,
    sh.problem_count,
    sh.last_problem_reason,
    sh.last_problem_table,
    sh.notified_at,
    sh.updated_at
  FROM public.sync_health sh
  JOIN auth.users u              ON u.id = sh.user_id
  LEFT JOIN public.organizations o ON o.id = sh.organization_id
  WHERE public.is_admin()
  ORDER BY sh.problem_count DESC, sh.pending_count DESC, sh.last_sync_at DESC NULLS LAST;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_sync_health() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_mark_sync_health_notified(p_user_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.sync_health
  SET notified_at = now()
  WHERE user_id = p_user_id
    AND public.is_admin();
$$;

GRANT EXECUTE ON FUNCTION public.admin_mark_sync_health_notified(uuid) TO authenticated;

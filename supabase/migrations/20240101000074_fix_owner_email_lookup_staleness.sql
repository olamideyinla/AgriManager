-- ── Migration 074: fix stale-email mismatch in owner lookup ────────────────
-- lookup_organization_id_by_owner_email() matched against app_users.email —
-- a denormalized copy, not a live reference. app_users.id is only
-- conventionally equal to auth.users.id (documented, not a DB-enforced FK
-- with ON DELETE CASCADE), so a deleted/recreated auth account can leave an
-- orphaned app_users row behind with a stale email that still matches a
-- lookup — silently misattributing a sponsorship to the wrong farmer.
-- Fixed by matching against the live auth.users.email instead; same
-- signature, same authorization logic, no caller changes needed.

CREATE OR REPLACE FUNCTION public.lookup_organization_id_by_owner_email(p_email text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT au.organization_id
  FROM public.app_users au
  JOIN auth.users u ON u.id = au.id
  WHERE u.email = p_email AND au.role = 'owner' AND au.is_active = true
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.institution_users
        WHERE user_id = auth.uid() AND role = 'owner' AND is_active = true
      )
    )
  LIMIT 1;
$$;

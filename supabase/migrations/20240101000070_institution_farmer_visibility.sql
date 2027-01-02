-- ── Migration 070: let a sponsored farmer see their sponsor's name ─────────
-- subscriptions.sponsor_institution_id lets the farmer's billing page show
-- "Sponsored by [Institution]", but institutions' RLS only allowed the
-- is_admin() superadmin and the institution's own staff to read it — an
-- ordinary org member embedding institutions(name) via their subscription
-- row got nothing back. Adds the one missing read path: an org member may
-- read the institution that is currently sponsoring their own org.

DROP POLICY IF EXISTS "sponsored_org_members_select_institution" ON public.institutions;
CREATE POLICY "sponsored_org_members_select_institution" ON public.institutions
  FOR SELECT TO authenticated
  USING (
    id IN (
      SELECT sponsor_institution_id FROM public.subscriptions
      WHERE organization_id = public.get_user_org_id()
        AND sponsor_institution_id IS NOT NULL
    )
  );

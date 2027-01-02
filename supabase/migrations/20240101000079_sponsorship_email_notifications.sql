-- ── Migration 079: sponsorship email notifications ─────────────────────────
-- Every sponsorship/field-officer phase so far deliberately skipped email —
-- discovery was in-app only. Real gap: a farmer who doesn't happen to open
-- the app never learns an institution wants to sponsor them. Closes this
-- for the sponsorship flow specifically (not field-officer requests, which
-- stay in-app-only for now) with two emails: one when the request is
-- created, one confirming enrollment once accepted — both mention the
-- institution handles billing.
--
-- No new extension, no new edge function, no auth changes: pg_net/
-- supabase_vault are already installed and working (migration 057, used
-- today by 3 cron jobs) — net.http_post with the vault-stored
-- service-role key is a proven pattern, and send-notice's
-- isAuthorizedCaller() already accepts a service-role JWT, so calling it
-- from here needs zero changes to that function or who can call it.
--
-- The email send is wrapped in its own BEGIN...EXCEPTION block (an
-- implicit savepoint) so a Resend outage never blocks or rolls back the
-- actual sponsorship action — the email is best-effort, the write isn't.

CREATE OR REPLACE FUNCTION public.request_sponsored_entitlement(
  p_institution_id uuid,
  p_organization_id uuid,
  p_tier text DEFAULT 'pro',
  p_expires_at timestamptz DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_force_active boolean DEFAULT false,
  p_cohort_id uuid DEFAULT NULL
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
  v_farmer_email text;
  v_farmer_name text;
  v_institution_name text;
BEGIN
  IF NOT (v_is_admin OR public.is_institution_owner(p_institution_id)) THEN
    RAISE EXCEPTION 'Not authorized to sponsor on behalf of this institution';
  END IF;

  IF p_cohort_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.institution_cohorts
    WHERE id = p_cohort_id AND institution_id = p_institution_id
  ) THEN
    RAISE EXCEPTION 'Cohort does not belong to this institution';
  END IF;

  -- Only an admin can skip farmer consent; an institution-initiated request
  -- always starts pending, no matter what it's called with.
  v_status := CASE WHEN p_force_active AND v_is_admin THEN 'active' ELSE 'pending_consent' END;

  INSERT INTO public.sponsored_entitlements (
    institution_id, organization_id, tier, status, expires_at, notes, created_by,
    invited_at, invite_expires_at, responded_at, cohort_id
  )
  VALUES (
    p_institution_id, p_organization_id, coalesce(p_tier, 'pro'), v_status, p_expires_at, p_notes, auth.uid(),
    now(), now() + interval '14 days',
    CASE WHEN v_status = 'active' THEN now() ELSE NULL END,
    p_cohort_id
  )
  RETURNING id INTO v_id;

  IF v_status = 'pending_consent' THEN
    BEGIN
      SELECT u.email, coalesce(au.full_name, u.email)
      INTO v_farmer_email, v_farmer_name
      FROM public.app_users au
      JOIN auth.users u ON u.id = au.id
      WHERE au.organization_id = p_organization_id AND au.role = 'owner' AND au.is_active = true
      LIMIT 1;

      SELECT name INTO v_institution_name FROM public.institutions WHERE id = p_institution_id;

      IF v_farmer_email IS NOT NULL THEN
        PERFORM net.http_post(
          url := 'https://fixcmlmzcwndxscptqff.supabase.co/functions/v1/send-notice',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
          ),
          body := jsonb_build_object(
            'to', v_farmer_email,
            'template', 'sponsorship-request',
            'vars', jsonb_build_object(
              'name', v_farmer_name,
              'institutionName', coalesce(v_institution_name, 'An institution'),
              'tier', upper(coalesce(p_tier, 'pro'))
            )
          )
        );
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL; -- best-effort notification; never block the sponsorship request
    END;
  END IF;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_sponsored_entitlement(p_entitlement_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org uuid;
  v_institution_id uuid;
  v_tier text;
  v_farmer_email text;
  v_farmer_name text;
  v_institution_name text;
BEGIN
  SELECT organization_id, institution_id, tier INTO v_org, v_institution_id, v_tier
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

  BEGIN
    SELECT u.email, coalesce(au.full_name, u.email)
    INTO v_farmer_email, v_farmer_name
    FROM public.app_users au
    JOIN auth.users u ON u.id = au.id
    WHERE au.id = auth.uid();

    SELECT name INTO v_institution_name FROM public.institutions WHERE id = v_institution_id;

    IF v_farmer_email IS NOT NULL THEN
      PERFORM net.http_post(
        url := 'https://fixcmlmzcwndxscptqff.supabase.co/functions/v1/send-notice',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
        ),
        body := jsonb_build_object(
          'to', v_farmer_email,
          'template', 'sponsorship-active',
          'vars', jsonb_build_object(
            'name', v_farmer_name,
            'institutionName', coalesce(v_institution_name, 'your institution'),
            'tier', upper(coalesce(v_tier, 'pro'))
          )
        )
      );
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NULL; -- best-effort notification; never block acceptance
  END;
END;
$$;

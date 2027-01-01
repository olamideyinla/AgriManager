-- ── Migration 060: farmer-to-farmer referral program ────────────────────────────
-- Every signed-up farmer (not just approved Partners) gets their own auto-issued
-- referral code + link, and earns a cash commission when someone they refer
-- upgrades to Pro. Deliberately parallel to, not reusing, the Partner program
-- tables (partners/partner_referrals/partner_commissions/partner_payouts) — this
-- is a flat, no-application, auto-issued perk for ordinary users; mixing it into
-- the curated Partner program's tables/tiers/admin tooling would corrupt both.
--
-- Key difference from the Partner program: conversion here is AUTOMATIC, hooked
-- into verify-subscription-payment (the one place a real Paystack payment is
-- confirmed) — not a manual admin action. The Partner program has no such hook
-- today; building a new manual-only system at farmer scale wouldn't scale the
-- same way the curated, small Partner roster does.

-- ── app_users.referral_code ──────────────────────────────────────────────────

ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;

CREATE OR REPLACE FUNCTION public.generate_user_referral_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_code text;
  v_tries int := 0;
BEGIN
  IF NEW.referral_code IS NOT NULL THEN
    RETURN NEW;
  END IF;

  LOOP
    v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.app_users WHERE referral_code = v_code);
    v_tries := v_tries + 1;
    EXIT WHEN v_tries > 10; -- effectively unreachable at this table's scale; just a safety valve
  END LOOP;

  NEW.referral_code := v_code;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_referral_code ON public.app_users;
CREATE TRIGGER trg_user_referral_code
  BEFORE INSERT ON public.app_users
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_user_referral_code();

-- Backfill every existing app_users row (the trigger above only fires on INSERT).
DO $$
DECLARE
  r record;
  v_code text;
BEGIN
  FOR r IN SELECT id FROM public.app_users WHERE referral_code IS NULL LOOP
    LOOP
      v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.app_users WHERE referral_code = v_code);
    END LOOP;
    UPDATE public.app_users SET referral_code = v_code WHERE id = r.id;
  END LOOP;
END;
$$;

-- ── user_referrals ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_referrals (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id   uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_org_id    uuid        REFERENCES public.organizations(id) ON DELETE SET NULL,
  referred_email     text,
  status             text        NOT NULL DEFAULT 'signup'
                                  CHECK (status IN ('signup','converted','churned')),
  plan_type          text        CHECK (plan_type IN ('pro_monthly','pro_annual')),
  subscription_amount numeric(10,2),
  converted_at       timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (referrer_user_id, referred_org_id)
);

CREATE INDEX IF NOT EXISTS user_referrals_referrer_idx ON public.user_referrals(referrer_user_id);
CREATE INDEX IF NOT EXISTS user_referrals_org_idx      ON public.user_referrals(referred_org_id);

-- ── user_referral_commissions ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_referral_commissions (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_id      uuid        NOT NULL REFERENCES public.user_referrals(id) ON DELETE CASCADE,
  period           text        NOT NULL,   -- e.g. '2027-01'
  commission_type  text        NOT NULL CHECK (commission_type IN ('initial','renewal')),
  amount           numeric(10,2) NOT NULL,
  rate             numeric(5,4) NOT NULL,
  status           text        NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending','approved','paid')),
  paid_at          timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (referral_id, period)  -- a retried/duplicate payment-verification call can never double-commission
);

CREATE INDEX IF NOT EXISTS user_referral_commissions_referrer_idx ON public.user_referral_commissions(referrer_user_id);
CREATE INDEX IF NOT EXISTS user_referral_commissions_referral_idx ON public.user_referral_commissions(referral_id);

-- ── user_referral_payouts ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_referral_payouts (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id   uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period             text        NOT NULL,
  total_amount       numeric(10,2) NOT NULL,
  commission_ids     uuid[]      NOT NULL DEFAULT '{}',
  status             text        NOT NULL DEFAULT 'requested'
                                  CHECK (status IN ('requested','processing','paid','rejected')),
  payment_reference  text,
  requested_at       timestamptz NOT NULL DEFAULT now(),
  paid_at            timestamptz
);

CREATE INDEX IF NOT EXISTS user_referral_payouts_referrer_idx ON public.user_referral_payouts(referrer_user_id);

-- ── record_user_referral() ───────────────────────────────────────────────────
-- Called from the client right after a brand-new signup completes (mirrors
-- record_partner_referral). Silently no-ops on an unknown code, a self-referral,
-- or a referred org that's already been recorded — never blocks signup.

CREATE OR REPLACE FUNCTION public.record_user_referral(
  ref_code  text,
  org_id    uuid,
  ref_email text DEFAULT ''
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_user_id uuid;
  v_referrer_org_id  uuid;
BEGIN
  SELECT id, organization_id INTO v_referrer_user_id, v_referrer_org_id
  FROM public.app_users
  WHERE referral_code = ref_code
  LIMIT 1;

  IF v_referrer_user_id IS NULL THEN
    RETURN; -- invalid code — silently ignore
  END IF;

  IF v_referrer_org_id = org_id THEN
    RETURN; -- self-referral — silently ignore
  END IF;

  INSERT INTO public.user_referrals (referrer_user_id, referred_org_id, referred_email, status)
  VALUES (v_referrer_user_id, org_id, ref_email, 'signup')
  ON CONFLICT (referrer_user_id, referred_org_id) DO NOTHING;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_user_referral(text, uuid, text) TO authenticated;

-- ── Row Level Security ───────────────────────────────────────────────────────

ALTER TABLE public.user_referrals             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_referral_commissions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_referral_payouts      ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_referrals_select_own" ON public.user_referrals
  FOR SELECT TO authenticated
  USING (referrer_user_id = auth.uid());

CREATE POLICY "user_referral_commissions_select_own" ON public.user_referral_commissions
  FOR SELECT TO authenticated
  USING (referrer_user_id = auth.uid());

CREATE POLICY "user_referral_payouts_select_own" ON public.user_referral_payouts
  FOR SELECT TO authenticated
  USING (referrer_user_id = auth.uid());

-- Hardened the same way migration 055 hardened partner_payouts_insert_own (C3):
-- never let the client insert an arbitrary status or amount — only a fresh
-- 'requested' row for their own commissions.
CREATE POLICY "user_referral_payouts_insert_own" ON public.user_referral_payouts
  FOR INSERT TO authenticated
  WITH CHECK (
    status = 'requested'
    AND referrer_user_id = auth.uid()
  );

-- Admin bypass (same pattern as the existing admin_partner_*_all policies).
CREATE POLICY "admin_user_referrals_all" ON public.user_referrals
  FOR ALL TO authenticated
  USING (auth.email() = 'olamide.eyinla@gmail.com')
  WITH CHECK (auth.email() = 'olamide.eyinla@gmail.com');

CREATE POLICY "admin_user_referral_commissions_all" ON public.user_referral_commissions
  FOR ALL TO authenticated
  USING (auth.email() = 'olamide.eyinla@gmail.com')
  WITH CHECK (auth.email() = 'olamide.eyinla@gmail.com');

CREATE POLICY "admin_user_referral_payouts_all" ON public.user_referral_payouts
  FOR ALL TO authenticated
  USING (auth.email() = 'olamide.eyinla@gmail.com')
  WITH CHECK (auth.email() = 'olamide.eyinla@gmail.com');

-- ── Migration 063: Partner commission ledger + automation hardening ────────
-- The Partner program has never had automated commission creation — every
-- commission to date was created by an admin manually flipping a referral to
-- 'converted'. This adds the columns/constraints needed for the new
-- webhook-driven engine (see verify-subscription-payment edge function) to
-- safely create recurring renewal commissions: a currency/transaction/
-- subscription trail for the ledger, and a UNIQUE(referral_id, period) so the
-- same payment event can never create two commission rows.

ALTER TABLE public.partner_commissions
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'NGN',
  ADD COLUMN IF NOT EXISTS transaction_reference text,
  ADD COLUMN IF NOT EXISTS subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL;

-- Plain ADD CONSTRAINT has no IF NOT EXISTS form in Postgres — guard it
-- explicitly so this migration stays safe to replay.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'partner_commissions_referral_period_unique'
  ) THEN
    ALTER TABLE public.partner_commissions
      ADD CONSTRAINT partner_commissions_referral_period_unique UNIQUE (referral_id, period);
  END IF;
END;
$$;

ALTER TABLE public.partner_payouts
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'NGN',
  ADD COLUMN IF NOT EXISTS payout_currency text,
  ADD COLUMN IF NOT EXISTS exchange_rate numeric(12, 6);

-- Harden the existing admin-manual-conversion trigger so it can never
-- double-insert against the new automated path for the same (referral_id,
-- period) — whichever path (admin click or real payment webhook) gets there
-- first for a given period wins; the other is a no-op.
CREATE OR REPLACE FUNCTION public.partner_auto_commission()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_rate   numeric(5,4) := 0.20;
  v_amount numeric(10,2);
  v_period text;
BEGIN
  IF NEW.status = 'converted' AND OLD.status != 'converted' THEN

    IF NEW.subscription_amount IS NOT NULL AND NEW.subscription_amount > 0 THEN
      v_amount := round(NEW.subscription_amount * v_rate, 2);
    ELSE
      v_amount := CASE
        WHEN NEW.plan_type = 'pro_annual' THEN 24000.00
        ELSE 3000.00
      END;
    END IF;

    v_period := to_char(now(), 'YYYY-MM');

    INSERT INTO public.partner_commissions (
      partner_id, referral_id, period, commission_type, amount, rate, status
    ) VALUES (
      NEW.partner_id, NEW.id, v_period, 'initial', v_amount, v_rate, 'pending'
    )
    ON CONFLICT (referral_id, period) DO NOTHING;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Self-referral guard, mirroring record_user_referral()'s existing check: a
-- partner cannot earn a commission by referring an org they themselves
-- belong to (partners.user_id and app_users.id share the same auth.users.id
-- space — partner and farmer accounts are the same underlying auth user).
CREATE OR REPLACE FUNCTION public.record_partner_referral(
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
  v_partner_id uuid;
BEGIN
  SELECT id INTO v_partner_id
  FROM partners
  WHERE referral_code = ref_code
    AND status = 'approved'
  LIMIT 1;

  IF v_partner_id IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM app_users
    WHERE organization_id = org_id
      AND id = (SELECT user_id FROM partners WHERE id = v_partner_id)
  ) THEN
    RETURN; -- self-referral — silently ignore
  END IF;

  IF EXISTS (
    SELECT 1 FROM partner_referrals
    WHERE partner_id = v_partner_id AND referred_org_id = org_id
  ) THEN
    RETURN;
  END IF;

  INSERT INTO partner_referrals (
    partner_id, referred_org_id, referred_email, status
  ) VALUES (
    v_partner_id, org_id, ref_email, 'signup'
  );
END;
$$;

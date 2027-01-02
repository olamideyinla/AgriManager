-- ── Migration 065: Volume bonus automation ───────────────────────────────────
-- The advertised 5%/10%/15% volume bonuses have been pure marketing copy —
-- partners.tier is never written anywhere except its 'standard' default.
-- Qualification is lifetime active (non-churned) referred subscribers, never
-- resets, and badges are permanent once earned (user decision — the existing
-- marketing copy's "that quarter" language was internally contradictory
-- against the Silver/Gold "badge" framing and is being corrected alongside
-- this). Nothing in this codebase ever sets partner_referrals.status to
-- 'churned' today, so "active converted count" is monotonically
-- non-decreasing in practice — computing the rate fresh each time already
-- satisfies "permanent once earned" without extra downgrade protection.

-- Pure threshold lookup — the one place the 10/25/50 -> 5%/10%/15% mapping
-- is defined. Takes a count, not a partner id, so callers in different timing
-- contexts (see below) can supply a correctly-adjusted count.
CREATE OR REPLACE FUNCTION public.partner_bonus_rate_for_count(v_count integer)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN v_count >= 50 THEN 0.15
    WHEN v_count >= 25 THEN 0.10
    WHEN v_count >= 10 THEN 0.05
    ELSE 0
  END;
$$;

-- Convenience wrapper for callers where the referral's conversion has ALREADY
-- been persisted (e.g. the edge function, which updates partner_referrals.status
-- before computing the commission) — a plain current-count lookup is correct here.
CREATE OR REPLACE FUNCTION public.partner_bonus_rate(p_partner_id uuid)
RETURNS numeric
LANGUAGE sql
STABLE
AS $$
  SELECT public.partner_bonus_rate_for_count(
    (SELECT count(*) FROM public.partner_referrals
     WHERE partner_id = p_partner_id AND status = 'converted')
  );
$$;

GRANT EXECUTE ON FUNCTION public.partner_bonus_rate_for_count(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.partner_bonus_rate(uuid) TO authenticated;

-- Badge promotion — upgrade only, never downgrades an existing silver/gold
-- tier. AFTER trigger: by this point NEW.status is already persisted as
-- 'converted', so a plain count is correct (no +1 needed here).
CREATE OR REPLACE FUNCTION public.partner_update_tier()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.partner_referrals
  WHERE partner_id = NEW.partner_id AND status = 'converted';

  UPDATE public.partners
  SET tier = CASE
      WHEN v_count >= 50 THEN 'gold'
      WHEN v_count >= 25 AND tier = 'standard' THEN 'silver'
      ELSE tier
    END,
    updated_at = now()
  WHERE id = NEW.partner_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_partner_update_tier ON public.partner_referrals;
CREATE TRIGGER trg_partner_update_tier
  AFTER UPDATE ON public.partner_referrals
  FOR EACH ROW
  WHEN (NEW.status = 'converted' AND OLD.status IS DISTINCT FROM 'converted')
  EXECUTE FUNCTION public.partner_update_tier();

-- Apply the bonus to the admin-manual-conversion path (always 'initial' type).
-- BEFORE trigger: NEW.status hasn't been persisted yet, so the plain
-- partner_bonus_rate() count would miss THIS referral's own conversion —
-- explicitly count it (+1) so a partner's very 10th/25th/50th referral
-- itself qualifies for the bonus, not just the one after it.
CREATE OR REPLACE FUNCTION public.partner_auto_commission()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_rate          numeric(5,4);
  v_amount        numeric(10,2);
  v_period        text;
  v_existing_count integer;
BEGIN
  IF NEW.status = 'converted' AND OLD.status != 'converted' THEN
    SELECT count(*) INTO v_existing_count
    FROM public.partner_referrals
    WHERE partner_id = NEW.partner_id AND status = 'converted';

    v_rate := 0.20 + public.partner_bonus_rate_for_count(v_existing_count + 1);

    IF NEW.subscription_amount IS NOT NULL AND NEW.subscription_amount > 0 THEN
      v_amount := round(NEW.subscription_amount * v_rate, 2);
    ELSE
      v_amount := round(CASE
        WHEN NEW.plan_type = 'pro_annual' THEN 24000.00
        ELSE 3000.00
      END * (v_rate / 0.20), 2);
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

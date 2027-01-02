-- ── Migration 078: institutional billing/invoicing ─────────────────────────
-- Institutions can sponsor farmers at no cost to themselves today — no
-- mechanism tracks what an institution owes or records that they've paid.
-- Billed at the same per-tier rate individual subscribers pay (no new
-- institutional price list), generated as a monthly rollup an admin
-- triggers manually — matching partner_payouts' existing 100% manual
-- payment-tracking pattern (admin types a reference string, clicks paid;
-- no payment-gateway integration here either).
--
-- Tier pricing (CURRENCY_MAP.DEFAULT.pro/x) lives in a TypeScript config,
-- not the database — duplicating it into SQL would create a second source
-- of truth that drifts. So line items are computed client-side (same
-- pattern AdminPartnerDetailPage.tsx already uses for commission amounts)
-- and persisted via one function that RECOMPUTES each line's amount from
-- its own rate/days server-side before trusting it — this is a financial
-- record, the server doesn't take the client's total on faith.

CREATE TABLE IF NOT EXISTS public.institution_invoices (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id    uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  period_start      date NOT NULL,
  period_end        date NOT NULL,
  currency          text NOT NULL DEFAULT 'USD',
  total_amount      numeric(12,2) NOT NULL DEFAULT 0,
  status            text NOT NULL DEFAULT 'issued'
                      CHECK (status IN ('issued', 'paid', 'cancelled')),
  payment_reference text,
  notes             text,
  created_by        uuid REFERENCES auth.users(id),
  issued_at         timestamptz NOT NULL DEFAULT now(),
  paid_at           timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.institution_invoice_line_items (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id              uuid NOT NULL REFERENCES public.institution_invoices(id) ON DELETE CASCADE,
  institution_id          uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  sponsored_entitlement_id uuid REFERENCES public.sponsored_entitlements(id) ON DELETE SET NULL,
  organization_name       text NOT NULL,
  tier                    text NOT NULL,
  active_days             integer NOT NULL,
  daily_rate              numeric(10,4) NOT NULL,
  amount                  numeric(10,2) NOT NULL,
  created_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS institution_invoices_institution_idx ON public.institution_invoices(institution_id);
CREATE INDEX IF NOT EXISTS institution_invoice_line_items_invoice_idx ON public.institution_invoice_line_items(invoice_id);
CREATE INDEX IF NOT EXISTS institution_invoice_line_items_institution_idx ON public.institution_invoice_line_items(institution_id);

ALTER TABLE public.institution_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_invoice_line_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_institution_invoices_all" ON public.institution_invoices;
CREATE POLICY "admin_institution_invoices_all" ON public.institution_invoices
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_invoices" ON public.institution_invoices;
CREATE POLICY "institution_members_select_invoices" ON public.institution_invoices
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

DROP POLICY IF EXISTS "admin_institution_invoice_line_items_all" ON public.institution_invoice_line_items;
CREATE POLICY "admin_institution_invoice_line_items_all" ON public.institution_invoice_line_items
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "institution_members_select_invoice_line_items" ON public.institution_invoice_line_items;
CREATE POLICY "institution_members_select_invoice_line_items" ON public.institution_invoice_line_items
  FOR SELECT TO authenticated
  USING (public.is_institution_member(institution_id));

-- ── Create an invoice. Admin-only — institutions never create or mark
-- their own bills. Recomputes each line's amount server-side from its own
-- active_days/daily_rate rather than trusting a client-supplied amount. ───

CREATE OR REPLACE FUNCTION public.create_institution_invoice(
  p_institution_id uuid,
  p_period_start date,
  p_period_end date,
  p_currency text,
  p_line_items jsonb,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invoice_id uuid;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_amount numeric(10,2);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin can generate an institution invoice';
  END IF;

  INSERT INTO public.institution_invoices (
    institution_id, period_start, period_end, currency, total_amount, notes, created_by
  )
  VALUES (
    p_institution_id, p_period_start, p_period_end, coalesce(p_currency, 'USD'), 0, p_notes, auth.uid()
  )
  RETURNING id INTO v_invoice_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_line_items)
  LOOP
    v_amount := round(
      (v_item->>'active_days')::numeric * (v_item->>'daily_rate')::numeric,
      2
    );
    v_total := v_total + v_amount;

    INSERT INTO public.institution_invoice_line_items (
      invoice_id, institution_id, sponsored_entitlement_id, organization_name,
      tier, active_days, daily_rate, amount
    )
    VALUES (
      v_invoice_id, p_institution_id,
      NULLIF(v_item->>'sponsored_entitlement_id', '')::uuid,
      v_item->>'organization_name',
      v_item->>'tier',
      (v_item->>'active_days')::integer,
      (v_item->>'daily_rate')::numeric,
      v_amount
    );
  END LOOP;

  UPDATE public.institution_invoices SET total_amount = v_total, updated_at = now() WHERE id = v_invoice_id;

  RETURN v_invoice_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_institution_invoice(uuid, date, date, text, jsonb, text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.create_institution_invoice(uuid, date, date, text, jsonb, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_institution_invoice_paid(p_invoice_id uuid, p_payment_reference text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin can mark an invoice paid';
  END IF;

  UPDATE public.institution_invoices
  SET status = 'paid', payment_reference = p_payment_reference, paid_at = now(), updated_at = now()
  WHERE id = p_invoice_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_institution_invoice_paid(uuid, text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.mark_institution_invoice_paid(uuid, text) TO authenticated;

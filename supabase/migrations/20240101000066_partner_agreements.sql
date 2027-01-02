-- ── Migration 066: Institutional/Strategic agreement management ────────────
-- Phase B only built public enquiry intake (partner_enquiries) — there was
-- no way to record or track an actual negotiated agreement. This adds that,
-- admin-only throughout (these terms are individually negotiated, never
-- public, and never touch the standard partner_commissions pipeline).
--
-- Scope note: "document_references" stores {label, url} pairs (e.g. a link
-- to an external doc/drive folder), not real file hosting — no file-upload
-- infrastructure exists anywhere in this codebase yet, and building it is a
-- separate piece of work, not a small addition to this migration.

CREATE TABLE IF NOT EXISTS public.partner_agreements (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id                 uuid REFERENCES public.partner_enquiries(id) ON DELETE SET NULL,
  category                   text NOT NULL CHECK (category IN ('institutional', 'strategic')),
  organisation_name          text NOT NULL,
  country                    text NOT NULL,
  contact_name               text,
  contact_email              text,
  start_date                 date,
  end_date                   date,
  commercial_terms           text,
  commission_structure       text,
  subscription_arrangement   text,
  volume_commitment          text,
  payment_arrangement        text,
  document_references        jsonb NOT NULL DEFAULT '[]'::jsonb,
  review_date                date,
  status                     text NOT NULL DEFAULT 'draft'
                               CHECK (status IN ('draft', 'negotiating', 'awaiting_approval', 'active', 'expired', 'suspended', 'terminated')),
  notes                      text,
  created_at                 timestamptz NOT NULL DEFAULT now(),
  updated_at                 timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS partner_agreements_category_idx ON public.partner_agreements(category);
CREATE INDEX IF NOT EXISTS partner_agreements_status_idx   ON public.partner_agreements(status);
CREATE INDEX IF NOT EXISTS partner_agreements_enquiry_idx  ON public.partner_agreements(enquiry_id);

ALTER TABLE public.partner_agreements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "partner_agreements_admin_all" ON public.partner_agreements;
CREATE POLICY "partner_agreements_admin_all" ON public.partner_agreements
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

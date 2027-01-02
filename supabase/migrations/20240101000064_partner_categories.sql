-- ── Migration 064: Partner categories (Business) + Institutional/Strategic
-- enquiry intake ──────────────────────────────────────────────────────────
-- Today every partner applicant is treated identically as an individual
-- referral partner — there's no Business/Institutional/Strategic
-- differentiation anywhere in the schema. Business partners get the exact
-- same standard commission pipeline as individuals (partners/
-- partner_referrals/partner_commissions, unchanged rates), just with extra
-- business fields. Institutional/Strategic orgs are NOT routed through that
-- pipeline at all — they're individually negotiated, so this only adds a
-- lightweight public enquiry intake table for admin follow-up, not a
-- commission-bearing account.

ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS partner_category text NOT NULL DEFAULT 'individual'
    CHECK (partner_category IN ('individual', 'business')),
  ADD COLUMN IF NOT EXISTS business_name text,
  ADD COLUMN IF NOT EXISTS business_website text,
  ADD COLUMN IF NOT EXISTS business_category text,
  ADD COLUMN IF NOT EXISTS operating_locations text,
  ADD COLUMN IF NOT EXISTS representatives jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.partner_enquiries (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category                   text NOT NULL CHECK (category IN ('institutional', 'strategic')),
  organisation_name          text NOT NULL,
  organisation_type          text,
  country                    text NOT NULL,
  website                    text,
  contact_name               text NOT NULL,
  contact_position           text,
  email                      text NOT NULL,
  phone                      text,
  network_size               text,
  proposed_partnership       text NOT NULL,
  expected_scale             text,
  integration_requirements   text,
  distribution_opportunities text,
  commercial_objectives      text,
  status                     text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  created_at                 timestamptz NOT NULL DEFAULT now(),
  updated_at                 timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS partner_enquiries_category_idx ON public.partner_enquiries(category);
CREATE INDEX IF NOT EXISTS partner_enquiries_status_idx   ON public.partner_enquiries(status);

ALTER TABLE public.partner_enquiries ENABLE ROW LEVEL SECURITY;

-- Public enquiry form — no login required, matches the spec's instruction
-- not to force institutional/strategic orgs through the ordinary affiliate
-- registration. No anon SELECT/UPDATE — submitters can't read back the list.
DROP POLICY IF EXISTS "partner_enquiries_insert_public" ON public.partner_enquiries;
CREATE POLICY "partner_enquiries_insert_public" ON public.partner_enquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "partner_enquiries_admin_all" ON public.partner_enquiries;
CREATE POLICY "partner_enquiries_admin_all" ON public.partner_enquiries
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

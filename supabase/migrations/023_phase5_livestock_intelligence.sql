-- Phase 5: Livestock Intelligence
-- Adds reproductive_events, withdrawal_records, market_prices tables.
--
-- NOTE: this migration was corrected (reconciliation) to match the client schema
-- and to actually apply. The original used TEXT ids/org_id with foreign keys to
-- UUID columns (which Postgres rejects as "incompatible types"), an org_id column
-- the client never sends for the enterprise-scoped tables, and a text = uuid RLS
-- comparison. reproductive_events and withdrawal_records are enterprise-scoped
-- (the client carries enterprise_instance_id, not an org id) and use the existing
-- SECURITY DEFINER user_can_access_enterprise(); market_prices is org-scoped.

-- ── reproductive_events ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.reproductive_events (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enterprise_instance_id uuid NOT NULL REFERENCES public.enterprise_instances(id) ON DELETE CASCADE,
  animal_id              uuid,
  animal_tag_id          text,
  event_type             text NOT NULL,
  event_date             date NOT NULL,
  litter_size            integer,
  litter_size_alive      integer,
  male_count             integer,
  female_count           integer,
  weaning_weight         numeric(8,3),
  gestation_days         integer,
  sire_tag_id            text,
  dam_tag_id             text,
  notes                  text,
  recorded_by            text,
  sync_status            text NOT NULL DEFAULT 'pending',
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reproductive_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reproductive_events_access" ON public.reproductive_events
  FOR ALL
  USING (public.user_can_access_enterprise(enterprise_instance_id))
  WITH CHECK (public.user_can_access_enterprise(enterprise_instance_id));

CREATE INDEX IF NOT EXISTS idx_reproductive_events_enterprise
  ON public.reproductive_events (enterprise_instance_id, event_date DESC);

-- ── withdrawal_records ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.withdrawal_records (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enterprise_instance_id uuid NOT NULL REFERENCES public.enterprise_instances(id) ON DELETE CASCADE,
  medication_name        text NOT NULL,
  active_ingredient      text,
  treatment_date         date NOT NULL,
  withdrawal_days        integer NOT NULL,
  withdrawal_end_date    date NOT NULL,
  affects_meat           boolean NOT NULL DEFAULT false,
  affects_eggs           boolean NOT NULL DEFAULT false,
  affects_milk           boolean NOT NULL DEFAULT false,
  number_of_animals      integer,
  animal_tag_ids         text,
  notes                  text,
  recorded_by            text,
  sync_status            text NOT NULL DEFAULT 'pending',
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.withdrawal_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "withdrawal_records_access" ON public.withdrawal_records
  FOR ALL
  USING (public.user_can_access_enterprise(enterprise_instance_id))
  WITH CHECK (public.user_can_access_enterprise(enterprise_instance_id));

CREATE INDEX IF NOT EXISTS idx_withdrawal_records_enterprise
  ON public.withdrawal_records (enterprise_instance_id, withdrawal_end_date DESC);

-- ── market_prices ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.market_prices (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  commodity       text NOT NULL,
  price_per_unit  numeric(14,4) NOT NULL,
  unit            text NOT NULL,
  price_date      date NOT NULL,
  source          text,
  notes           text,
  sync_status     text NOT NULL DEFAULT 'pending',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.market_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "market_prices_access" ON public.market_prices
  FOR ALL
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());

CREATE INDEX IF NOT EXISTS idx_market_prices_org_commodity
  ON public.market_prices (organization_id, commodity, price_date DESC);

-- ── Migration 061: body weight sampling for cattle (beef cost/kg) ───────────────
-- Mirrors broiler_daily_records' body_weight_sample_avg/body_weight_sample_size
-- (migration 000, initial_schema.sql) so beef cattle enterprises can compute a
-- real cost-per-kg unit economics figure the same way broilers already do,
-- instead of only cost-per-head. Optional — dairy cattle can use it too, but
-- the entry form only surfaces it for beef herds since dairy's primary yield
-- metric is milk, not live weight.

ALTER TABLE public.cattle_daily_records
  ADD COLUMN IF NOT EXISTS body_weight_sample_avg  NUMERIC(6,3),
  ADD COLUMN IF NOT EXISTS body_weight_sample_size INT;

COMMENT ON COLUMN public.cattle_daily_records.body_weight_sample_avg
  IS 'Average live weight of sampled cattle (kg). Used for cost-per-kg unit economics on beef herds.';
COMMENT ON COLUMN public.cattle_daily_records.body_weight_sample_size
  IS 'Number of cattle weighed to produce body_weight_sample_avg.';

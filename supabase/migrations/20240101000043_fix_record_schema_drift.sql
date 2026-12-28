-- ── Migration 043: reconcile record-table schema drift ───────────────────────
-- Two client fields/values were shipped without a matching migration, so pushes
-- failed on a fully-synced device:
--   • layer_daily_records: client sends morning_eggs / evening_eggs (the two-round
--     egg split) but the columns never existed on the server (PGRST204).
--   • inventory_items: client InventoryCategory includes 'produce', but the CHECK
--     constraint didn't allow it (23514).
-- Idempotent.

ALTER TABLE public.layer_daily_records
  ADD COLUMN IF NOT EXISTS morning_eggs integer,
  ADD COLUMN IF NOT EXISTS evening_eggs integer;

ALTER TABLE public.inventory_items
  DROP CONSTRAINT IF EXISTS inventory_items_category_check;
ALTER TABLE public.inventory_items
  ADD CONSTRAINT inventory_items_category_check
  CHECK (category IN (
    'feed', 'medication', 'fertilizer', 'seed',
    'chemical', 'fuel', 'packaging', 'produce', 'other'
  ));

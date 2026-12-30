-- ============================================================
-- 045 — Soft-delete support for cross-device deletion propagation (P1 / G1)
-- ============================================================
-- Adds a nullable `deleted_at timestamptz` to every synced table.
--
-- The client deletes a record locally (hard delete) and queues a "tombstone".
-- On sync it issues `UPDATE <table> SET deleted_at = <ts> WHERE id = <id>`, which
-- the existing BEFORE UPDATE trigger turns into a bump of `server_updated_at`.
-- Every other device then pulls that row via the server_updated_at delta cursor,
-- sees `deleted_at` set, and removes its local copy — so a deletion made on one
-- device never silently reappears on another (invariant Rule 8).
--
-- Nothing else changes: `deleted_at IS NULL` for all existing rows (not deleted),
-- RLS is unaffected (setting deleted_at keeps organization_id, so the org-scoped
-- UPDATE WITH CHECK still passes), and pulls still `select *` so tombstoned rows
-- are returned for propagation. Idempotent — safe to re-run.
--
-- Apply via the Supabase dashboard SQL editor (the CLI can't reach this project).
-- ============================================================

DO $$
DECLARE
  t text;
  synced_tables text[] := ARRAY[
    'organizations', 'farm_locations', 'infrastructures', 'enterprise_instances',
    'layer_daily_records', 'broiler_daily_records', 'cattle_daily_records',
    'fish_daily_records', 'pig_daily_records', 'rabbit_daily_records',
    'custom_animal_daily_records', 'crop_activity_records',
    'inventory_items', 'inventory_transactions', 'financial_transactions',
    'contacts', 'app_users', 'invoice_settings', 'invoices', 'invoice_items',
    'invoice_payments', 'receipts', 'receipt_items', 'payroll_settings',
    'worker_payroll_profiles', 'payroll_runs', 'payslip_records',
    'remittance_obligations', 'batch_closeouts', 'thinning_records',
    'placement_records', 'fish_stocking_records', 'litter_condition_logs',
    'soil_test_records', 'post_harvest_records', 'animal_records',
    'animal_weight_entries', 'animal_events', 'enterprise_budgets',
    'recurring_transactions', 'purchase_orders', 'purchase_order_items',
    'financial_budgets', 'reproductive_events', 'withdrawal_records',
    'market_prices', 'machines', 'maintenance_schedules', 'maintenance_records',
    'fuel_logs', 'usage_logs'
  ];
BEGIN
  FOREACH t IN ARRAY synced_tables LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ',
        t
      );
    END IF;
  END LOOP;
END $$;

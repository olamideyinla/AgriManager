-- ============================================================
-- 046 — Backfill server_updated_at on tables added after the initial schema
-- ============================================================
-- REGRESSION FIX. Migration 000 gave the original tables a trigger-maintained
-- `server_updated_at` (+ index) and the client delta-pull (PR #62 / P2) cursors on
-- it. But ~33 tables added in LATER migrations (invoicing, payroll, machinery,
-- animal registry, procurement, phase records, recurring txns, budgets, market
-- prices, withdrawals, reproductive events) never got the column — so on those
-- tables the client pull now 400s with `42703: column server_updated_at does not
-- exist` and they stop pulling entirely.
--
-- This adds, for each missing table: the `server_updated_at` column (defaulting to
-- now() so existing rows backfill and pull once), the BEFORE UPDATE trigger that
-- bumps it (reusing public.update_server_updated_at), and the cursor index. The
-- original tables already have all three and are intentionally excluded (no
-- duplicate indexes/triggers). Idempotent — safe to re-run.
--
-- Apply via the Supabase dashboard SQL editor (the CLI can't reach this project).
-- No client redeploy needed: once the columns exist, the deployed client's pulls
-- succeed on the next sync.
-- ============================================================

DO $$
DECLARE
  t text;
  missing_tables text[] := ARRAY[
    'invoice_settings', 'invoices', 'invoice_items', 'invoice_payments',
    'receipts', 'receipt_items',
    'payroll_settings', 'worker_payroll_profiles', 'payroll_runs',
    'payslip_records', 'remittance_obligations',
    'batch_closeouts', 'thinning_records', 'placement_records',
    'fish_stocking_records', 'litter_condition_logs', 'soil_test_records',
    'post_harvest_records',
    'animal_records', 'animal_weight_entries', 'animal_events',
    'enterprise_budgets', 'recurring_transactions',
    'purchase_orders', 'purchase_order_items', 'financial_budgets',
    'reproductive_events', 'withdrawal_records', 'market_prices',
    'maintenance_schedules', 'maintenance_records', 'fuel_logs', 'usage_logs'
  ];
BEGIN
  FOREACH t IN ARRAY missing_tables LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;

    EXECUTE format(
      'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS server_updated_at TIMESTAMPTZ NOT NULL DEFAULT now()',
      t
    );
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_%s_srv ON public.%I (server_updated_at)',
      t, t
    );
    EXECUTE format('DROP TRIGGER IF EXISTS set_server_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_server_updated_at BEFORE UPDATE ON public.%I '
      'FOR EACH ROW EXECUTE FUNCTION public.update_server_updated_at()',
      t
    );
  END LOOP;
END $$;

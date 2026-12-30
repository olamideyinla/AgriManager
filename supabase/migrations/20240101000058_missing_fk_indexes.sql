-- ── Migration 058: add missing indexes on FK columns used heavily in RLS ───────
-- docs/audits/database-audit.md §7 / performance-audit.md §4 flagged FK
-- columns with no supporting index — these are exactly the columns RLS
-- policies filter/join on for every row scanned (organization_id,
-- enterprise_instance_id, etc. across the per-record daily-log tables).
-- Re-derived the precise list live via pg_constraint/pg_index (32 columns,
-- more than the audit's original sampled estimate of ~20).
--
-- Plain CREATE INDEX (not CONCURRENTLY): this app's current data volumes are
-- small (the admin's own registered-user counts this session were in the
-- dozens, not millions of rows per table), so a brief lock during creation is
-- low risk at this scale — CONCURRENTLY also can't run inside the transaction
-- this migration file is applied in. Revisit with CONCURRENTLY + a dedicated
-- non-transactional run if these tables ever grow large enough for this to
-- matter.

create index if not exists idx_inventory_transactions_supplier_id on public.inventory_transactions (supplier_id);
create index if not exists idx_financial_transactions_counterparty_id on public.financial_transactions (counterparty_id);
create index if not exists idx_partner_commissions_source_commission_id on public.partner_commissions (source_commission_id);

create index if not exists idx_batch_closeouts_enterprise_instance_id on public.batch_closeouts (enterprise_instance_id);
create index if not exists idx_batch_closeouts_organization_id on public.batch_closeouts (organization_id);

create index if not exists idx_thinning_records_enterprise_instance_id on public.thinning_records (enterprise_instance_id);
create index if not exists idx_thinning_records_organization_id on public.thinning_records (organization_id);

create index if not exists idx_placement_records_enterprise_instance_id on public.placement_records (enterprise_instance_id);
create index if not exists idx_placement_records_organization_id on public.placement_records (organization_id);

create index if not exists idx_fish_stocking_records_enterprise_instance_id on public.fish_stocking_records (enterprise_instance_id);
create index if not exists idx_fish_stocking_records_organization_id on public.fish_stocking_records (organization_id);

create index if not exists idx_litter_condition_logs_enterprise_instance_id on public.litter_condition_logs (enterprise_instance_id);
create index if not exists idx_litter_condition_logs_organization_id on public.litter_condition_logs (organization_id);

create index if not exists idx_soil_test_records_enterprise_instance_id on public.soil_test_records (enterprise_instance_id);
create index if not exists idx_soil_test_records_organization_id on public.soil_test_records (organization_id);

create index if not exists idx_post_harvest_records_enterprise_instance_id on public.post_harvest_records (enterprise_instance_id);
create index if not exists idx_post_harvest_records_organization_id on public.post_harvest_records (organization_id);

create index if not exists idx_animal_records_dam_id on public.animal_records (dam_id);
create index if not exists idx_animal_records_sire_id on public.animal_records (sire_id);
create index if not exists idx_animal_records_organization_id on public.animal_records (organization_id);

create index if not exists idx_animal_events_enterprise_instance_id on public.animal_events (enterprise_instance_id);
create index if not exists idx_animal_events_organization_id on public.animal_events (organization_id);

create index if not exists idx_enterprise_budgets_organization_id on public.enterprise_budgets (organization_id);

create index if not exists idx_purchase_order_items_purchase_order_id on public.purchase_order_items (purchase_order_id);

create index if not exists idx_machines_assigned_location_id on public.machines (assigned_location_id);
create index if not exists idx_maintenance_records_schedule_id on public.maintenance_records (schedule_id);
create index if not exists idx_fuel_logs_enterprise_instance_id on public.fuel_logs (enterprise_instance_id);
create index if not exists idx_usage_logs_enterprise_instance_id on public.usage_logs (enterprise_instance_id);

create index if not exists idx_invoices_enterprise_instance_id on public.invoices (enterprise_instance_id);

create index if not exists idx_receipts_enterprise_instance_id on public.receipts (enterprise_instance_id);
create index if not exists idx_receipts_linked_invoice_id on public.receipts (linked_invoice_id);

create index if not exists idx_animal_weight_entries_enterprise_instance_id on public.animal_weight_entries (enterprise_instance_id);
create index if not exists idx_animal_weight_entries_organization_id on public.animal_weight_entries (organization_id);

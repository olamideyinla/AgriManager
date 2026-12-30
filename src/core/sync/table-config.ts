// ── Sync table configuration ──────────────────────────────────────────────────

/** Order matters: parent tables must be pushed before child tables. */
export const SYNC_ORDER = [
  'organizations',
  'farmLocations',
  'infrastructures',
  'enterpriseInstances',
  'layerDailyRecords',
  'broilerDailyRecords',
  'cattleDailyRecords',
  'fishDailyRecords',
  'pigDailyRecords',
  'rabbitDailyRecords',
  'customAnimalDailyRecords',
  'cropActivityRecords',
  'inventoryItems',
  'inventoryTransactions',
  'financialTransactions',
  'contacts',
  'appUsers',
  'invoiceSettings',
  'invoices',
  'invoiceItems',
  'invoicePayments',
  'receipts',
  'receiptItems',
  'payrollSettings',
  'workerPayrollProfiles',
  'payrollRuns',
  'payslipRecords',
  'remittanceObligations',
  'batchCloseouts',
  'thinningRecords',
  'placementRecords',
  'fishStockingRecords',
  'litterConditionLogs',
  'soilTestRecords',
  'postHarvestRecords',
  'animalRecords',
  'animalWeightEntries',
  'animalEvents',
  'enterpriseBudgets',
  'recurringTransactions',
  'purchaseOrders',
  'purchaseOrderItems',
  'financialBudgets',
  'reproductiveEvents',
  'withdrawalRecords',
  'marketPrices',
  'machines',
  'maintenanceSchedules',
  'maintenanceRecords',
  'fuelLogs',
  'usageLogs',
] as const

export type SyncTableName = typeof SYNC_ORDER[number]

/** Dexie table name → Supabase table name (snake_case). */
export const TABLE_SUPABASE_NAME: Record<SyncTableName, string> = {
  organizations: 'organizations',
  farmLocations: 'farm_locations',
  infrastructures: 'infrastructures',
  enterpriseInstances: 'enterprise_instances',
  layerDailyRecords: 'layer_daily_records',
  broilerDailyRecords: 'broiler_daily_records',
  cattleDailyRecords: 'cattle_daily_records',
  fishDailyRecords: 'fish_daily_records',
  pigDailyRecords: 'pig_daily_records',
  rabbitDailyRecords: 'rabbit_daily_records',
  customAnimalDailyRecords: 'custom_animal_daily_records',
  cropActivityRecords: 'crop_activity_records',
  inventoryItems: 'inventory_items',
  inventoryTransactions: 'inventory_transactions',
  financialTransactions: 'financial_transactions',
  contacts: 'contacts',
  appUsers: 'app_users',
  invoiceSettings: 'invoice_settings',
  invoices: 'invoices',
  invoiceItems: 'invoice_items',
  invoicePayments: 'invoice_payments',
  receipts: 'receipts',
  receiptItems: 'receipt_items',
  payrollSettings: 'payroll_settings',
  workerPayrollProfiles: 'worker_payroll_profiles',
  payrollRuns: 'payroll_runs',
  payslipRecords: 'payslip_records',
  remittanceObligations: 'remittance_obligations',
  batchCloseouts: 'batch_closeouts',
  thinningRecords: 'thinning_records',
  placementRecords: 'placement_records',
  fishStockingRecords: 'fish_stocking_records',
  litterConditionLogs: 'litter_condition_logs',
  soilTestRecords: 'soil_test_records',
  postHarvestRecords: 'post_harvest_records',
  animalRecords: 'animal_records',
  animalWeightEntries: 'animal_weight_entries',
  animalEvents: 'animal_events',
  enterpriseBudgets: 'enterprise_budgets',
  recurringTransactions: 'recurring_transactions',
  purchaseOrders: 'purchase_orders',
  purchaseOrderItems: 'purchase_order_items',
  financialBudgets: 'financial_budgets',
  reproductiveEvents: 'reproductive_events',
  withdrawalRecords: 'withdrawal_records',
  marketPrices: 'market_prices',
  machines: 'machines',
  maintenanceSchedules: 'maintenance_schedules',
  maintenanceRecords: 'maintenance_records',
  fuelLogs: 'fuel_logs',
  usageLogs: 'usage_logs',
}

/**
 * Fields to strip from the payload before sending to Supabase.
 * - `syncStatus` is a client-only field.
 * - `serverUpdatedAt` is the server-authoritative delta-sync cursor column
 *   (`server_updated_at`): the DB sets it via trigger and it "must never be
 *   trusted from the client payload" (schema comment). We read it on pull to
 *   advance the cursor, but must never send it back on push.
 * - `deletedAt` is the server soft-delete marker (`deleted_at`): it is only ever
 *   set through the explicit tombstone push path, never on a normal row upsert,
 *   so a routine create/update can't accidentally resurrect or delete a row.
 */
export const CLIENT_ONLY_FIELDS = new Set(['syncStatus', 'serverUpdatedAt', 'deletedAt'])

// ── Key transformers ──────────────────────────────────────────────────────────

/** Convert a camelCase string to snake_case. */
export function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
}

/** Convert a snake_case string to camelCase. */
export function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
}

/**
 * Transform all keys of an object from camelCase → snake_case,
 * stripping any client-only fields.
 */
export function toSupabaseRecord(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record)) {
    if (CLIENT_ONLY_FIELDS.has(key)) continue
    out[camelToSnake(key)] = value
  }
  return out
}

/**
 * Transform all keys of an object from snake_case → camelCase.
 */
export function fromSupabaseRecord(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record)) {
    out[snakeToCamel(key)] = value
  }
  return out
}

/** Tables that have a `syncStatus` Dexie index (use `.where()` for efficiency). */
export const INDEXED_SYNC_STATUS_TABLES = new Set<SyncTableName>([
  'layerDailyRecords',
  'broilerDailyRecords',
  'cattleDailyRecords',
  'fishDailyRecords',
  'pigDailyRecords',
  'rabbitDailyRecords',
  'customAnimalDailyRecords',
  'cropActivityRecords',
])

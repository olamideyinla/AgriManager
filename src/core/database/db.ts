import Dexie, { type EntityTable } from 'dexie'
import type {
  Organization, FarmLocation, Infrastructure, EnterpriseInstance,
  LayerDailyRecord, BroilerDailyRecord, CattleDailyRecord,
  FishDailyRecord, CropActivityRecord,
  PigDailyRecord, RabbitDailyRecord, CustomAnimalDailyRecord,
  InventoryItem, InventoryTransaction, FinancialTransaction,
  Contact, AppUser, Alert,
  HealthProtocol, ScheduledHealthEvent,
  Worker, AttendanceRecord, CasualLaborEntry, PayrollEntry,
  DailyTaskChecklist, DailyTask, ReminderSchedule, TaskTemplate,
  Invoice, InvoiceItem, InvoicePayment,
  Receipt, ReceiptItem, InvoiceSettings,
  PayrollSettings, WorkerPayrollProfile, PayrollRun, PayslipRecord, RemittanceObligation,
  BatchCloseout, ThinningRecord, PlacementRecord, FishStockingRecord,
  LitterConditionLog, SoilTestRecord, PostHarvestRecord,
  AnimalRecord, AnimalWeightEntry, AnimalEvent, EnterpriseBudget,
  RecurringTransaction,
  PurchaseOrder, PurchaseOrderItem, FinancialBudget,
  ReproductiveEvent, WithdrawalRecord, MarketPrice,
  Machine, MaintenanceSchedule, MaintenanceRecord, FuelLog, UsageLog,
} from '../../shared/types'
import type { ConflictRecord } from '../sync/conflict-resolver'

// ── AuditRecord ───────────────────────────────────────────────────────────────

export interface AuditRecord {
  id: string
  userId: string
  userFullName: string
  action: 'create' | 'update' | 'delete'
  tableName: string
  recordId: string
  /** JSON-stringified diff: { fieldName: { old, new } } for update, full record for create/delete */
  changes: string
  enterpriseInstanceId?: string
  timestamp: string  // ISO 8601
}

export interface SyncMeta {
  tableName: string
  lastSyncedAt: string  // ISO 8601
}

// P1 (G1): a durable record of a deletion, so it propagates across devices.
// Local deletes stay HARD (reads need no filtering); this queue tells the next
// sync to soft-delete the server row (deleted_at = now()), which other devices
// then pull and apply — so a deleted record never silently reappears (Rule 8).
export interface Tombstone {
  id: string            // `${tableName}:${recordId}`
  tableName: string
  recordId: string
  organizationId?: string
  deletedAt: string     // ISO 8601
  syncStatus: 'pending' | 'synced'
}

// P3 (G3): the last server-synced snapshot of a record, so a concurrent edit can
// be resolved with a 3-way merge (base vs local vs remote) instead of a blind
// newer-timestamp-wins that discards the other device's field changes.
export interface SyncBase {
  id: string            // `${tableName}:${recordId}`
  snapshot: Record<string, unknown>
  at: string            // ISO 8601
}

// A record the server permanently rejected (bad FK / RLS / constraint / schema).
// Quarantined so it can't jam the rest of sync; surfaced on /sync for the user to
// retry or remove.
export interface SyncProblem {
  id: string            // `${tableName}:${recordId}`
  tableName: string
  recordId: string
  reason: string        // human-readable error text
  code?: string         // postgres error code if present (e.g. 42501, 22P02)
  label?: string        // best-effort description of the record
  at: string            // ISO 8601
}

export class AgriDatabase extends Dexie {
  organizations!: EntityTable<Organization, 'id'>
  farmLocations!: EntityTable<FarmLocation, 'id'>
  infrastructures!: EntityTable<Infrastructure, 'id'>
  enterpriseInstances!: EntityTable<EnterpriseInstance, 'id'>
  layerDailyRecords!: EntityTable<LayerDailyRecord, 'id'>
  broilerDailyRecords!: EntityTable<BroilerDailyRecord, 'id'>
  cattleDailyRecords!: EntityTable<CattleDailyRecord, 'id'>
  fishDailyRecords!: EntityTable<FishDailyRecord, 'id'>
  cropActivityRecords!: EntityTable<CropActivityRecord, 'id'>
  pigDailyRecords!: EntityTable<PigDailyRecord, 'id'>
  rabbitDailyRecords!: EntityTable<RabbitDailyRecord, 'id'>
  customAnimalDailyRecords!: EntityTable<CustomAnimalDailyRecord, 'id'>
  inventoryItems!: EntityTable<InventoryItem, 'id'>
  inventoryTransactions!: EntityTable<InventoryTransaction, 'id'>
  financialTransactions!: EntityTable<FinancialTransaction, 'id'>
  contacts!: EntityTable<Contact, 'id'>
  appUsers!: EntityTable<AppUser, 'id'>
  alerts!: EntityTable<Alert, 'id'>
  conflicts!: EntityTable<ConflictRecord, 'id'>
  auditLog!: EntityTable<AuditRecord, 'id'>
  syncMeta!: EntityTable<SyncMeta, 'tableName'>
  syncProblems!: EntityTable<SyncProblem, 'id'>
  tombstones!: EntityTable<Tombstone, 'id'>
  syncBases!: EntityTable<SyncBase, 'id'>
  healthProtocols!: EntityTable<HealthProtocol, 'id'>
  scheduledHealthEvents!: EntityTable<ScheduledHealthEvent, 'id'>
  workers!: EntityTable<Worker, 'id'>
  attendanceRecords!: EntityTable<AttendanceRecord, 'id'>
  casualLaborEntries!: EntityTable<CasualLaborEntry, 'id'>
  payrollEntries!: EntityTable<PayrollEntry, 'id'>
  dailyTaskChecklists!: EntityTable<DailyTaskChecklist, 'id'>
  dailyTasks!: EntityTable<DailyTask, 'id'>
  reminderSchedules!: EntityTable<ReminderSchedule, 'id'>
  taskTemplates!: EntityTable<TaskTemplate, 'id'>
  invoices!: EntityTable<Invoice, 'id'>
  invoiceItems!: EntityTable<InvoiceItem, 'id'>
  invoicePayments!: EntityTable<InvoicePayment, 'id'>
  receipts!: EntityTable<Receipt, 'id'>
  receiptItems!: EntityTable<ReceiptItem, 'id'>
  invoiceSettings!: EntityTable<InvoiceSettings, 'id'>
  payrollSettings!: EntityTable<PayrollSettings, 'id'>
  workerPayrollProfiles!: EntityTable<WorkerPayrollProfile, 'id'>
  payrollRuns!: EntityTable<PayrollRun, 'id'>
  payslipRecords!: EntityTable<PayslipRecord, 'id'>
  remittanceObligations!: EntityTable<RemittanceObligation, 'id'>
  batchCloseouts!: EntityTable<BatchCloseout, 'id'>
  thinningRecords!: EntityTable<ThinningRecord, 'id'>
  placementRecords!: EntityTable<PlacementRecord, 'id'>
  fishStockingRecords!: EntityTable<FishStockingRecord, 'id'>
  litterConditionLogs!: EntityTable<LitterConditionLog, 'id'>
  soilTestRecords!: EntityTable<SoilTestRecord, 'id'>
  postHarvestRecords!: EntityTable<PostHarvestRecord, 'id'>
  animalRecords!: EntityTable<AnimalRecord, 'id'>
  animalWeightEntries!: EntityTable<AnimalWeightEntry, 'id'>
  animalEvents!: EntityTable<AnimalEvent, 'id'>
  enterpriseBudgets!: EntityTable<EnterpriseBudget, 'id'>
  recurringTransactions!: EntityTable<RecurringTransaction, 'id'>
  purchaseOrders!: EntityTable<PurchaseOrder, 'id'>
  purchaseOrderItems!: EntityTable<PurchaseOrderItem, 'id'>
  financialBudgets!: EntityTable<FinancialBudget, 'id'>
  reproductiveEvents!: EntityTable<ReproductiveEvent, 'id'>
  withdrawalRecords!: EntityTable<WithdrawalRecord, 'id'>
  marketPrices!: EntityTable<MarketPrice, 'id'>
  machines!: EntityTable<Machine, 'id'>
  maintenanceSchedules!: EntityTable<MaintenanceSchedule, 'id'>
  maintenanceRecords!: EntityTable<MaintenanceRecord, 'id'>
  fuelLogs!: EntityTable<FuelLog, 'id'>
  usageLogs!: EntityTable<UsageLog, 'id'>

  constructor() {
    super('agri-manager-db')

    this.version(1).stores({
      organizations:
        '&id',
      farmLocations:
        '&id, organizationId',
      infrastructures:
        '&id, farmLocationId, status',
      enterpriseInstances:
        '&id, infrastructureId, enterpriseType, status, startDate',
      // Compound index [enterpriseInstanceId+date] is the primary query pattern
      layerDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
      broilerDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
      cattleDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
      fishDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
      cropActivityRecords:
        '&id, enterpriseInstanceId, date, syncStatus',
      inventoryItems:
        '&id, organizationId, category',
      inventoryTransactions:
        '&id, inventoryItemId, type, date, enterpriseInstanceId',
      financialTransactions:
        '&id, organizationId, type, category, date, enterpriseInstanceId',
      contacts:
        '&id, organizationId, type',
      appUsers:
        '&id, organizationId, role',
      alerts:
        '&id, severity, isRead, enterpriseInstanceId, createdAt',
      syncMeta:
        '&tableName',
    })

    // v2 — adds pig, rabbit and custom animal daily record tables
    this.version(2).stores({
      pigDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
      rabbitDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
      customAnimalDailyRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date], syncStatus',
    })

    // v3 — adds conflicts table for sync conflict resolution
    this.version(3).stores({
      conflicts: '&id, tableName, recordId, resolved',
    })

    // v4 — adds auditLog table for user activity tracking
    this.version(4).stores({
      auditLog: '&id, userId, action, tableName, enterpriseInstanceId, timestamp',
    })

    // v5 — adds createdAt index to alerts (required for orderBy queries)
    this.version(5).stores({
      alerts: '&id, severity, isRead, enterpriseInstanceId, createdAt',
    })

    // v6 — adds health protocols and scheduled events tables
    this.version(6).stores({
      healthProtocols: '&id, organizationId, enterpriseType',
      scheduledHealthEvents: '&id, enterpriseInstanceId, scheduledDate, status, syncStatus',
    })

    // v7 — adds labor management tables
    this.version(7).stores({
      workers: '&id, organizationId, workerType, status',
      attendanceRecords: '&id, workerId, date, [workerId+date], syncStatus',
      casualLaborEntries: '&id, organizationId, date, enterpriseInstanceId, syncStatus',
      payrollEntries: '&id, workerId, periodStart, status, syncStatus',
    })

    // v8 — adds worker daily task checklist + reminder + task template tables
    this.version(8).stores({
      dailyTaskChecklists: '&id, workerId, date, [workerId+date]',
      dailyTasks: '&id, checklistId, type, status, enterpriseInstanceId, [checklistId+status]',
      reminderSchedules: '&id, organizationId, role, reminderType',
      taskTemplates: '&id, organizationId, isActive, infrastructureId',
    })
    // v9 — adds invoicing (invoices, receipts, invoice settings)
    this.version(9).stores({
      invoices:
        '&id, organizationId, invoiceNumber, status, buyerId, issueDate, dueDate, [organizationId+status], [buyerId+status], syncStatus',
      invoiceItems:
        '&id, invoiceId',
      invoicePayments:
        '&id, invoiceId, receiptId, date',
      receipts:
        '&id, organizationId, receiptNumber, type, status, buyerId, date, [organizationId+type], [organizationId+date], syncStatus',
      receiptItems:
        '&id, receiptId',
      invoiceSettings:
        '&id, organizationId',
    })

    // v10 — adds payroll module tables
    this.version(10).stores({
      payrollSettings:
        '&id, organizationId',
      workerPayrollProfiles:
        '&id, workerId, organizationId',
      payrollRuns:
        '&id, organizationId, period, status, [organizationId+period]',
      payslipRecords:
        '&id, payrollRunId, workerId, period, [payrollRunId], [workerId+period]',
      remittanceObligations:
        '&id, organizationId, period, status, deductionType, [organizationId+period]',
    })

    // v11 — adds Phase 1 farm event record tables
    this.version(11).stores({
      batchCloseouts:
        '&id, enterpriseInstanceId, closeoutDate, [enterpriseInstanceId+closeoutDate]',
      thinningRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date]',
      placementRecords:
        '&id, enterpriseInstanceId, placementDate, [enterpriseInstanceId+placementDate]',
      fishStockingRecords:
        '&id, enterpriseInstanceId, stockingDate, [enterpriseInstanceId+stockingDate]',
      litterConditionLogs:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date]',
      soilTestRecords:
        '&id, enterpriseInstanceId, testDate, [enterpriseInstanceId+testDate]',
      postHarvestRecords:
        '&id, enterpriseInstanceId, date, [enterpriseInstanceId+date]',
    })

    // v12 — adds animal registry + enterprise budgets
    this.version(12).stores({
      animalRecords:
        '&id, enterpriseInstanceId, status, tagId, [enterpriseInstanceId+status]',
      animalWeightEntries:
        '&id, animalId, date, enterpriseInstanceId, [animalId+date]',
      animalEvents:
        '&id, animalId, date, eventType, [animalId+date]',
      enterpriseBudgets:
        '&id, enterpriseInstanceId, periodType, [enterpriseInstanceId+periodType]',
    })

    // v13 — adds recurring transactions
    this.version(13).stores({
      recurringTransactions:
        '&id, organizationId, isActive, nextDueDate, enterpriseInstanceId, [organizationId+isActive]',
    })

    // v14 — adds procurement (purchase orders) + financial budgets
    this.version(14).stores({
      purchaseOrders:
        '&id, organizationId, supplierId, status, orderDate, [organizationId+status]',
      purchaseOrderItems:
        '&id, purchaseOrderId, inventoryItemId',
      financialBudgets:
        '&id, organizationId, month, category, [organizationId+month]',
    })

    // v15 — adds reproductive events, withdrawal records, market prices
    this.version(15).stores({
      reproductiveEvents:
        '&id, enterpriseInstanceId, animalId, eventType, eventDate, [enterpriseInstanceId+eventType], syncStatus',
      withdrawalRecords:
        '&id, enterpriseInstanceId, withdrawalEndDate, [enterpriseInstanceId+withdrawalEndDate]',
      marketPrices:
        '&id, organizationId, commodity, priceDate, [organizationId+commodity]',
    })

    // v16 — adds poNumber index to purchaseOrders for reference lookups
    this.version(16).stores({
      purchaseOrders:
        '&id, organizationId, supplierId, status, orderDate, [organizationId+status], poNumber',
    })

    // v17 — adds machinery & equipment module
    this.version(17).stores({
      machines:
        '&id, organizationId, category, status, [organizationId+status]',
      maintenanceSchedules:
        '&id, machineId, nextDueDate',
      maintenanceRecords:
        '&id, machineId, date, type, [machineId+date]',
      fuelLogs:
        '&id, machineId, date, [machineId+date]',
      usageLogs:
        '&id, machineId, date, [machineId+date]',
    })

    // v18 — quarantine table for records the server permanently rejected
    this.version(18).stores({
      syncProblems:
        '&id, tableName, recordId, at',
    })

    // v19 — tombstones: durable deletion queue so deletes propagate across devices
    this.version(19).stores({
      tombstones:
        '&id, tableName, recordId, syncStatus',
    })

    // v20 — syncBases: last-synced snapshot per record for 3-way conflict merge
    this.version(20).stores({
      syncBases:
        '&id',
    })
  }
}

export const db = new AgriDatabase()


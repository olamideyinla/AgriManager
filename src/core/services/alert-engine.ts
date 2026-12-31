import { v4 as uuidv4 } from 'uuid'
import { subDays } from 'date-fns'
import { db } from '../database/db'
import { AlertRuleId, AlertThresholds } from '../config/constants'
import { henDayProductionPct, ross308WeightForDay } from './kpi-calculator'
import { checkBudgetAlerts } from './budget-alert-checker'
import { calculateNextMaintenanceDue } from '../../features/machinery/services/machinery-calculator'
import { nowIso } from '../../shared/types/base'
import type { Alert, AlertSeverity } from '../../shared/types'

export class AlertEngine {
  async checkAlerts(orgId: string): Promise<void> {
    const [user] = await db.appUsers.where('organizationId').equals(orgId).toArray()
    if (!user) return

    await Promise.all([
      this._checkLayerAlerts(orgId),
      this._checkBroilerAlerts(orgId),
      this._checkFishAlerts(orgId),
      this._checkInventoryAlerts(orgId),
      this._checkFinancialAlerts(orgId),
      this._checkOperationalAlerts(orgId),
      this._checkHealthAlerts(orgId),
      this._checkWithdrawalAlerts(orgId),
      this._checkMachineryAlerts(orgId),
      checkBudgetAlerts(orgId, this._maybeCreate.bind(this)),
    ])
  }

  private async _checkLayerAlerts(orgId: string): Promise<void> {
    const enterprises = await this._activeEnterprises(orgId, 'layer')

    for (const ent of enterprises) {
      const records = await db.layerDailyRecords
        .where('enterpriseInstanceId').equals(ent.id)
        .reverse().limit(8).sortBy('date')

      if (records.length < 2) continue
      const latest = records[records.length - 1]
      const prev = records[records.length - 2]

      // Production drop
      const latestHdp = henDayProductionPct(latest.totalEggs, ent.currentStockCount)
      const prevHdp = henDayProductionPct(prev.totalEggs, ent.currentStockCount)
      if (prevHdp >= AlertThresholds.layerMinHdpForDrop &&
          prevHdp - latestHdp >= AlertThresholds.layerProductionDropPts) {
        await this._maybeCreate({
          ruleId: AlertRuleId.layerProductionDrop,
          severity: 'high',
          message: `${ent.name}: HDP dropped from ${prevHdp.toFixed(1)}% to ${latestHdp.toFixed(1)}%`,
          enterpriseId: ent.id,
          actionRoute: `/enterprises/${ent.id}`,
          actionLabel: 'View Production unit',
        })
      }

      // Mortality spike
      const mort = latest.mortalityCount
      const mortPct = mort / ent.currentStockCount
      if (mort >= AlertThresholds.layerMortalityMinBirds &&
          mortPct >= AlertThresholds.layerMortalityPct) {
        await this._maybeCreate({
          ruleId: AlertRuleId.layerMortalitySpike,
          severity: 'high',
          message: `${ent.name}: ${mort} deaths (${(mortPct * 100).toFixed(2)}% of flock)`,
          enterpriseId: ent.id,
        })
      }

      // Feed anomaly (7-day average)
      if (records.length >= 7) {
        const avg7 = records.slice(-7).reduce((s, r) => s + r.feedConsumedKg, 0) / 7
        const deviation = Math.abs(latest.feedConsumedKg - avg7) / avg7
        if (avg7 > 0 && deviation >= AlertThresholds.layerFeedDeviationPct) {
          await this._maybeCreate({
            ruleId: AlertRuleId.layerFeedAnomaly,
            severity: 'medium',
            message: `${ent.name}: Feed consumption ${(deviation * 100).toFixed(0)}% off 7-day average`,
            enterpriseId: ent.id,
          })
        }
      }
    }
  }

  private async _checkBroilerAlerts(orgId: string): Promise<void> {
    const enterprises = await this._activeEnterprises(orgId, 'broiler')

    for (const ent of enterprises) {
      const records = await db.broilerDailyRecords
        .where('enterpriseInstanceId').equals(ent.id)
        .reverse().limit(1).toArray()

      if (!records.length) continue
      const latest = records[0]

      // Mortality spike
      const mort = latest.mortalityCount
      const mortPct = mort / ent.currentStockCount
      if (mort >= AlertThresholds.broilerMortalityMinBirds &&
          mortPct >= AlertThresholds.broilerMortalityPct) {
        await this._maybeCreate({
          ruleId: AlertRuleId.broilerMortalitySpike,
          severity: 'high',
          message: `${ent.name}: ${mort} deaths (${(mortPct * 100).toFixed(2)}% of batch)`,
          enterpriseId: ent.id,
        })
      }

      // Weight behind standard
      const dayAge = Math.floor((Date.now() - new Date(ent.startDate).getTime()) / 86400000)
      const standard = ross308WeightForDay(dayAge)
      if (standard && latest.bodyWeightSampleAvg) {
        const behind = (standard - latest.bodyWeightSampleAvg) / standard
        if (behind >= AlertThresholds.broilerWeightBehindPct) {
          await this._maybeCreate({
            ruleId: AlertRuleId.broilerWeightBehind,
            severity: 'medium',
            message: `${ent.name}: Weight ${latest.bodyWeightSampleAvg.toFixed(2)}kg vs ${standard.toFixed(2)}kg standard (day ${dayAge})`,
            enterpriseId: ent.id,
            dedupHours: 48,
          })
        }
      }

      // Near market
      if (ent.expectedEndDate) {
        const daysLeft = Math.floor((new Date(ent.expectedEndDate).getTime() - Date.now()) / 86400000)
        if (daysLeft >= 0 && daysLeft <= AlertThresholds.broilerNearMarketDays) {
          await this._maybeCreate({
            ruleId: AlertRuleId.broilerNearMarket,
            severity: 'info',
            message: `${ent.name}: ${daysLeft} day${daysLeft !== 1 ? 's' : ''} until expected market date`,
            enterpriseId: ent.id,
            dedupHours: 24,
          })
        }
      }
    }
  }

  private async _checkFishAlerts(orgId: string): Promise<void> {
    const enterprises = await this._activeEnterprises(orgId, 'fish')

    for (const ent of enterprises) {
      const records = await db.fishDailyRecords
        .where('enterpriseInstanceId').equals(ent.id)
        .reverse().limit(1).toArray()

      if (!records.length) continue
      const r = records[0]

      if (r.dissolvedOxygen !== undefined && r.dissolvedOxygen < AlertThresholds.fishDoLow) {
        await this._maybeCreate({
          ruleId: AlertRuleId.fishDoCritical,
          severity: 'critical',
          message: `${ent.name}: Dissolved oxygen critically low at ${r.dissolvedOxygen.toFixed(1)} mg/L`,
          enterpriseId: ent.id,
          dedupHours: 6,
        })
      }
      if (r.ammonia !== undefined && r.ammonia > AlertThresholds.fishAmmoniaHigh) {
        await this._maybeCreate({
          ruleId: AlertRuleId.fishAmmoniaHigh,
          severity: 'high',
          message: `${ent.name}: Ammonia at ${r.ammonia.toFixed(2)} mg/L (limit: 0.5)`,
          enterpriseId: ent.id,
        })
      }
      if (r.waterPh !== undefined &&
          (r.waterPh < AlertThresholds.fishPhMin || r.waterPh > AlertThresholds.fishPhMax)) {
        await this._maybeCreate({
          ruleId: AlertRuleId.fishPhOutOfRange,
          severity: 'high',
          message: `${ent.name}: pH ${r.waterPh.toFixed(1)} is outside safe range (6.5–9.0)`,
          enterpriseId: ent.id,
        })
      }
      if (r.waterTemp !== undefined &&
          (r.waterTemp < AlertThresholds.fishTempMin || r.waterTemp > AlertThresholds.fishTempMax)) {
        await this._maybeCreate({
          ruleId: AlertRuleId.fishTempExtreme,
          severity: 'high',
          message: `${ent.name}: Water temperature ${r.waterTemp.toFixed(1)}°C is outside safe range (18–32°C)`,
          enterpriseId: ent.id,
        })
      }
    }
  }

  private async _checkInventoryAlerts(orgId: string): Promise<void> {
    const items = await db.inventoryItems.where('organizationId').equals(orgId).toArray()

    for (const item of items) {
      if (item.reorderPoint == null) continue

      if (item.currentStock <= item.reorderPoint) {
        await this._maybeCreate({
          ruleId: AlertRuleId.invLowStock(item.id),
          severity: 'medium',
          message: `Low stock: ${item.name} has ${item.currentStock} ${item.unitOfMeasurement} (reorder at ${item.reorderPoint})`,
          actionRoute: '/inventory',
          actionLabel: 'View Inventory',
        })
      }
    }
  }

  private async _checkFinancialAlerts(orgId: string): Promise<void> {
    const now = new Date()
    // t.date is stored as a 'YYYY-MM-DD' string, not a Date — compare as strings
    // (lexicographic order matches chronological order for this format) so the
    // comparison doesn't silently coerce to NaN and filter out every row.
    const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)

    const txns = await db.financialTransactions
      .where('organizationId').equals(orgId)
      .filter(t => t.date >= from)
      .toArray()

    const income = txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const expenses = txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

    if (income > 0 && expenses / income >= AlertThresholds.finCostPct) {
      await this._maybeCreate({
        ruleId: AlertRuleId.finCostExceedingRevenue,
        severity: 'high',
        message: `Month-to-date costs (${((expenses / income) * 100).toFixed(0)}% of income) are approaching revenue`,
        actionRoute: '/financials',
        actionLabel: 'View Financials',
        dedupHours: 48,
      })
    }
  }

  private async _checkOperationalAlerts(orgId: string): Promise<void> {
    const enterprises = await this._activeEnterprises(orgId)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (const ent of enterprises) {
      // Batch nearing end
      if (ent.expectedEndDate) {
        const daysLeft = Math.floor((new Date(ent.expectedEndDate).getTime() - Date.now()) / 86400000)
        if (daysLeft >= 0 && daysLeft <= AlertThresholds.opBatchNearingEndDays) {
          await this._maybeCreate({
            ruleId: AlertRuleId.opBatchNearingEnd(ent.id),
            severity: 'info',
            message: `${ent.name}: Batch ends in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`,
            enterpriseId: ent.id,
            dedupHours: 24,
          })
        }
      }
    }
  }

  private async _checkMachineryAlerts(orgId: string): Promise<void> {
    const machines = await db.machines.where('organizationId').equals(orgId).toArray()
    if (machines.length === 0) return
    const machineIds = machines.map(m => m.id)
    const machineMap = new Map(machines.map(m => [m.id, m]))

    // Maintenance overdue / due soon
    const schedules = await db.maintenanceSchedules.where('machineId').anyOf(machineIds).toArray()
    for (const schedule of schedules) {
      const machine = machineMap.get(schedule.machineId)
      if (!machine) continue
      const due = calculateNextMaintenanceDue(schedule, machine)
      const unit = due.daysUntilDue != null ? 'days' : 'hours'
      const remaining = due.daysUntilDue ?? due.hoursUntilDue

      if (due.isOverdue && remaining != null) {
        await this._maybeCreate({
          ruleId: AlertRuleId.machineryMaintenanceOverdue(schedule.id),
          severity: 'high',
          message: `${machine.name}: ${schedule.name} is overdue by ${Math.abs(remaining)} ${unit}`,
          actionRoute: `/machinery/${machine.id}`,
          actionLabel: 'View Machine',
          dedupHours: 24,
        })
        continue
      }

      const dueSoon =
        (due.daysUntilDue != null && due.daysUntilDue <= AlertThresholds.machineryDueSoonDays) ||
        (due.hoursUntilDue != null && due.hoursUntilDue <= AlertThresholds.machineryDueSoonHours)
      if (dueSoon && remaining != null) {
        await this._maybeCreate({
          ruleId: AlertRuleId.machineryMaintenanceDueSoon(schedule.id),
          severity: 'medium',
          message: `${machine.name}: ${schedule.name} due in ${remaining} ${unit}`,
          actionRoute: `/machinery/${machine.id}`,
          actionLabel: 'View Machine',
          dedupHours: 24,
        })
      }
    }

    // Insurance expiring
    const today = new Date()
    for (const machine of machines) {
      if (!machine.insuranceExpiryDate) continue
      const daysLeft = Math.floor((new Date(machine.insuranceExpiryDate).getTime() - today.getTime()) / 86_400_000)
      if (daysLeft >= 0 && daysLeft <= AlertThresholds.machineryInsuranceExpiringDays) {
        await this._maybeCreate({
          ruleId: AlertRuleId.machineryInsuranceExpiring(machine.id),
          severity: 'medium',
          message: `Insurance for ${machine.name} expires on ${machine.insuranceExpiryDate}`,
          actionRoute: `/machinery/${machine.id}`,
          actionLabel: 'View Machine',
          dedupHours: 168,
        })
      }
    }

    // High fuel consumption — this week vs trailing 4-week average
    const weekAgo = subDays(today, 7)
    const fourWeeksAgo = subDays(today, 28)
    const fuelLogs = await db.fuelLogs.where('machineId').anyOf(machineIds).toArray()
    for (const machine of machines) {
      const logs = fuelLogs.filter(f => f.machineId === machine.id)
      const thisWeek = logs.filter(f => new Date(f.date) >= weekAgo).reduce((s, f) => s + f.quantity, 0)
      const trailing = logs.filter(f => new Date(f.date) >= fourWeeksAgo && new Date(f.date) < weekAgo)
      const avgWeekly = trailing.reduce((s, f) => s + f.quantity, 0) / 3
      if (avgWeekly > 0 && thisWeek > avgWeekly * AlertThresholds.machineryHighFuelConsumptionPct) {
        const pctOver = Math.round(((thisWeek - avgWeekly) / avgWeekly) * 100)
        await this._maybeCreate({
          ruleId: AlertRuleId.machineryHighFuelConsumption(machine.id),
          severity: 'medium',
          message: `${machine.name} fuel consumption is ${pctOver}% above average this week`,
          actionRoute: `/machinery/${machine.id}`,
          actionLabel: 'View Machine',
          dedupHours: 168,
        })
      }
    }
  }

  private async _maybeCreate(params: {
    ruleId: string
    severity: AlertSeverity
    message: string
    enterpriseId?: string
    actionRoute?: string
    actionLabel?: string
    dedupHours?: number
  }): Promise<void> {
    const dedupHours = params.dedupHours ?? AlertThresholds.defaultDedupHours
    const cutoff = new Date(Date.now() - dedupHours * 3600000)

    const cutoffIso = cutoff.toISOString()
    const existing = await db.alerts
      .filter(a =>
        a.type === params.ruleId &&
        !a.isDismissed &&
        a.createdAt >= cutoffIso &&
        a.enterpriseInstanceId === (params.enterpriseId ?? undefined)
      )
      .count()

    if (existing > 0) return

    const alert: Alert = {
      id: uuidv4(),
      type: params.ruleId,
      severity: params.severity,
      message: params.message,
      enterpriseInstanceId: params.enterpriseId,
      isRead: false,
      isDismissed: false,
      actionRoute: params.actionRoute,
      actionLabel: params.actionLabel,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      syncStatus: 'pending',
    }
    await db.alerts.add(alert)
  }

  private async _checkHealthAlerts(orgId: string): Promise<void> {
    const today = new Date().toISOString().slice(0, 10)
    const enterprises = await this._activeEnterprises(orgId)
    const enterpriseMap = new Map(enterprises.map(e => [e.id, e.name]))
    const enterpriseIds = enterprises.map(e => e.id)
    if (enterpriseIds.length === 0) return

    const events = await db.scheduledHealthEvents
      .where('enterpriseInstanceId').anyOf(enterpriseIds)
      .filter(e => e.status !== 'completed' && e.status !== 'skipped')
      .toArray()

    for (const evt of events) {
      const entName = enterpriseMap.get(evt.enterpriseInstanceId) ?? 'Production unit'
      if (evt.scheduledDate < today) {
        // Overdue
        await this._maybeCreate({
          ruleId: `health-event-${evt.id}`,
          severity: 'high',
          message: `Overdue: ${evt.name} for ${entName}`,
          enterpriseId: evt.enterpriseInstanceId,
          actionRoute: '/health',
          actionLabel: 'View Schedule',
          dedupHours: 24,
        })
      } else if (evt.scheduledDate === today) {
        // Due today
        await this._maybeCreate({
          ruleId: `health-due-${evt.id}`,
          severity: 'medium',
          message: `Due today: ${evt.name} for ${entName}`,
          enterpriseId: evt.enterpriseInstanceId,
          actionRoute: '/health',
          actionLabel: 'View Schedule',
          dedupHours: 12,
        })
      }
    }
  }

  private async _checkWithdrawalAlerts(orgId: string): Promise<void> {
    const today = new Date().toISOString().slice(0, 10)
    const enterprises = await this._activeEnterprises(orgId)
    const enterpriseIds = enterprises.map(e => e.id)
    if (enterpriseIds.length === 0) return

    const enterpriseMap = new Map(enterprises.map(e => [e.id, e.name]))

    const records = await db.withdrawalRecords
      .where('enterpriseInstanceId').anyOf(enterpriseIds)
      .filter(r => r.withdrawalEndDate >= today)
      .toArray()

    for (const record of records) {
      const daysLeft = Math.ceil(
        (new Date(record.withdrawalEndDate).getTime() - Date.now()) / 86_400_000
      )
      const entName = enterpriseMap.get(record.enterpriseInstanceId) ?? 'Production unit'
      const affects: string[] = []
      if (record.affectsMeat) affects.push('meat')
      if (record.affectsEggs) affects.push('eggs')
      if (record.affectsMilk) affects.push('milk')

      if (daysLeft <= 2) {
        await this._maybeCreate({
          ruleId: `withdrawal-critical-${record.id}`,
          severity: 'high',
          message: `${entName}: ${record.medicationName} withdrawal ends in ${daysLeft} day${daysLeft !== 1 ? 's' : ''} — no ${affects.join('/')} until then`,
          enterpriseId: record.enterpriseInstanceId,
          actionRoute: `/enterprises/${record.enterpriseInstanceId}`,
          actionLabel: 'View Production unit',
          dedupHours: 12,
        })
      } else if (daysLeft <= 7) {
        await this._maybeCreate({
          ruleId: `withdrawal-soon-${record.id}`,
          severity: 'medium',
          message: `${entName}: ${record.medicationName} withdrawal ends in ${daysLeft} days`,
          enterpriseId: record.enterpriseInstanceId,
          dedupHours: 24,
        })
      }
    }
  }

  private async _activeEnterprises(orgId: string, type?: string) {
    const infras = await db.infrastructures.toArray()
    const infrasForOrg = infras.filter(async (i) => {
      const loc = await db.farmLocations.get(i.farmLocationId)
      return loc?.organizationId === orgId
    })
    const infraIds = infrasForOrg.map(i => i.id)
    let q = db.enterpriseInstances
      .where('infrastructureId').anyOf(infraIds)
      .filter(e => e.status === 'active')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (type) q = q.filter(e => e.enterpriseType === type as any)
    return q.toArray()
  }
}

export const alertEngine = new AlertEngine()

import { db } from '../../database/db'

export interface MortalityAnalysisRow {
  enterpriseId: string
  name: string
  enterpriseType: string
  initialStock: number
  currentStock: number
  mortalityCount: number
  mortalityPct: number
  survivalPct: number
  recordDays: number
}

export interface MortalityAnalysisReport {
  generatedAt: string
  farmName: string
  dateRange: { from: string; to: string }
  rows: MortalityAnalysisRow[]
  summary: {
    totalInitialStock: number
    totalMortality: number
    avgMortalityPct: number
    worstEnterprise: string | null
  }
}

/** Daily-record tables that carry a mortality figure, keyed by enterprise type.
 *  Field name varies per table — mirrors the aggregation in use-daily-records.ts. */
const MORTALITY_SOURCES: Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { table: () => any; field: string }
> = {
  layers: { table: () => db.layerDailyRecords, field: 'mortalityCount' },
  broilers: { table: () => db.broilerDailyRecords, field: 'mortalityCount' },
  cattle_dairy: { table: () => db.cattleDailyRecords, field: 'deaths' },
  cattle_beef: { table: () => db.cattleDailyRecords, field: 'deaths' },
  fish: { table: () => db.fishDailyRecords, field: 'estimatedMortality' },
  pigs_breeding: { table: () => db.pigDailyRecords, field: 'mortalityCount' },
  pigs_growfinish: { table: () => db.pigDailyRecords, field: 'mortalityCount' },
  rabbit: { table: () => db.rabbitDailyRecords, field: 'mortalityCount' },
  custom_animal: { table: () => db.customAnimalDailyRecords, field: 'mortalityCount' },
}

export async function generateMortalityAnalysisReport(
  orgId: string,
  dateRange: { from: string; to: string },
  farmName: string,
): Promise<MortalityAnalysisReport> {
  const farmLocations = await db.farmLocations
    .where('organizationId')
    .equals(orgId)
    .toArray()
  const locationIds = new Set(farmLocations.map((l) => l.id))

  const allInfrastructures = await db.infrastructures.toArray()
  const orgInfras = allInfrastructures.filter((i) => locationIds.has(i.farmLocationId))
  const infraIds = new Set(orgInfras.map((i) => i.id))

  const allInstances = await db.enterpriseInstances.toArray()
  const relevantInstances = allInstances.filter((inst) => {
    if (!infraIds.has(inst.infrastructureId)) return false
    if (!(inst.enterpriseType in MORTALITY_SOURCES)) return false // crops have no mortality
    // Active during the date range
    const endDate = inst.actualEndDate ?? inst.expectedEndDate ?? dateRange.to
    return inst.startDate <= dateRange.to && endDate >= dateRange.from
  })

  const rows: MortalityAnalysisRow[] = []

  for (const inst of relevantInstances) {
    const source = MORTALITY_SOURCES[inst.enterpriseType]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const records: any[] = await source
      .table()
      .where('[enterpriseInstanceId+date]')
      .between([inst.id, dateRange.from], [inst.id, dateRange.to], true, true)
      .toArray()

    const mortalityCount = records.reduce((s, r) => s + (r[source.field] ?? 0), 0)
    const initialStock = inst.initialStockCount ?? 0
    const mortalityPct = initialStock > 0 ? (mortalityCount / initialStock) * 100 : 0
    const survivalPct = Math.max(0, 100 - mortalityPct)

    rows.push({
      enterpriseId: inst.id,
      name: inst.name,
      enterpriseType: inst.enterpriseType,
      initialStock,
      currentStock: inst.currentStockCount ?? 0,
      mortalityCount,
      mortalityPct: Math.round(mortalityPct * 10) / 10,
      survivalPct: Math.round(survivalPct * 10) / 10,
      recordDays: records.length,
    })
  }

  // Highest mortality first — that's what needs attention
  rows.sort((a, b) => b.mortalityPct - a.mortalityPct)

  const totalInitialStock = rows.reduce((s, r) => s + r.initialStock, 0)
  const totalMortality = rows.reduce((s, r) => s + r.mortalityCount, 0)
  const avgMortalityPct =
    totalInitialStock > 0 ? (totalMortality / totalInitialStock) * 100 : 0
  const worstEnterprise = rows.length > 0 && rows[0].mortalityCount > 0 ? rows[0].name : null

  return {
    generatedAt: new Date().toISOString(),
    farmName,
    dateRange,
    rows,
    summary: {
      totalInitialStock,
      totalMortality,
      avgMortalityPct: Math.round(avgMortalityPct * 10) / 10,
      worstEnterprise,
    },
  }
}

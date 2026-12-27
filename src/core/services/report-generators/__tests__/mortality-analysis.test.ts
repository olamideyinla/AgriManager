import { describe, it, expect } from 'vitest'
import { db } from '../../../database/db'
import { generateMortalityAnalysisReport } from '../mortality-analysis'
import {
  seedOrgHierarchy,
  createEnterpriseInstance,
  createLayerDailyRecord,
  createBroilerDailyRecord,
} from '../../../../test-utils/test-db'

const RANGE = { from: '2024-01-01', to: '2024-12-31' }

describe('generateMortalityAnalysisReport', () => {
  it('aggregates deaths per enterprise and computes mortality/survival %', async () => {
    const { org, infra } = await seedOrgHierarchy()

    const layers = createEnterpriseInstance(infra.id, {
      enterpriseType: 'layers',
      name: 'Layer Batch',
      initialStockCount: 1000,
      currentStockCount: 985,
    })
    await db.enterpriseInstances.put(layers)
    await db.layerDailyRecords.bulkPut([
      createLayerDailyRecord(layers.id, { date: '2024-03-01', mortalityCount: 10 }),
      createLayerDailyRecord(layers.id, { date: '2024-03-02', mortalityCount: 5 }),
    ])

    const report = await generateMortalityAnalysisReport(org.id, RANGE, 'Test Farm')

    expect(report.rows).toHaveLength(1)
    const row = report.rows[0]
    expect(row.mortalityCount).toBe(15)
    expect(row.mortalityPct).toBe(1.5) // 15 / 1000
    expect(row.survivalPct).toBe(98.5)
    expect(row.recordDays).toBe(2)
    expect(report.summary.totalMortality).toBe(15)
    expect(report.summary.worstEnterprise).toBe('Layer Batch')
  })

  it('excludes records outside the date range', async () => {
    const { org, infra } = await seedOrgHierarchy()
    const ent = createEnterpriseInstance(infra.id, {
      enterpriseType: 'layers',
      initialStockCount: 1000,
    })
    await db.enterpriseInstances.put(ent)
    await db.layerDailyRecords.bulkPut([
      createLayerDailyRecord(ent.id, { date: '2024-06-01', mortalityCount: 8 }),
      createLayerDailyRecord(ent.id, { date: '2023-06-01', mortalityCount: 99 }), // out of range
    ])

    const report = await generateMortalityAnalysisReport(org.id, RANGE, 'Test Farm')
    expect(report.rows[0].mortalityCount).toBe(8)
  })

  it('ranks the worst-hit enterprise first', async () => {
    const { org, infra } = await seedOrgHierarchy()
    const good = createEnterpriseInstance(infra.id, {
      enterpriseType: 'layers', name: 'Healthy Flock', initialStockCount: 1000,
    })
    const bad = createEnterpriseInstance(infra.id, {
      enterpriseType: 'broilers', name: 'Sick Flock', initialStockCount: 1000,
    })
    await db.enterpriseInstances.bulkPut([good, bad])
    await db.layerDailyRecords.put(createLayerDailyRecord(good.id, { date: '2024-03-01', mortalityCount: 5 }))
    await db.broilerDailyRecords.put(createBroilerDailyRecord(bad.id, { date: '2024-03-01', mortalityCount: 120 }))

    const report = await generateMortalityAnalysisReport(org.id, RANGE, 'Test Farm')
    expect(report.rows[0].name).toBe('Sick Flock')
    expect(report.summary.worstEnterprise).toBe('Sick Flock')
  })
})

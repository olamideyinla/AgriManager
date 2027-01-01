import { AlertTriangle } from 'lucide-react'
import { useUnitEconomics, type UnitEconomics } from '../../core/database/hooks/use-unit-economics'
import { useCurrency } from '../../shared/hooks/useCurrency'
import type { EnterpriseInstance, EnterpriseType } from '../../shared/types'
import type { FinancialCategory } from '../../shared/types/financial'

// Cost categories a fair unit-cost estimate should normally include, per
// enterprise type. Their absence doesn't prove nothing was spent — farmers
// often don't log unpaid family labor, or lump bulk feed purchases under
// 'other' — but whenever they're missing, the unit cost silently understates
// the true cost, so this is surfaced rather than shown as a bare, complete
// number.
const EXPECTED_CATEGORIES: Partial<Record<EnterpriseType, { category: FinancialCategory; label: string }[]>> = {
  layers:          [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }, { category: 'medication', label: 'medication' }],
  broilers:        [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }, { category: 'medication', label: 'medication' }],
  cattle_dairy:    [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }, { category: 'medication', label: 'medication' }],
  cattle_beef:     [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }, { category: 'medication', label: 'medication' }],
  fish:            [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }],
  pigs_breeding:   [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }, { category: 'medication', label: 'medication' }],
  pigs_growfinish: [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }, { category: 'medication', label: 'medication' }],
  rabbit:          [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }],
  custom_animal:   [{ category: 'feed', label: 'feed' }, { category: 'labor', label: 'labor' }],
  crop_annual:     [{ category: 'labor', label: 'labor' }],
  crop_perennial:  [{ category: 'labor', label: 'labor' }],
}

// Cost-per-head fallback label per type, used whenever the specialized
// per-output-unit metric below isn't available yet (e.g. a broiler batch
// with expenses logged but no body-weight sample taken yet has costPerKgMeat
// = undefined) — every type still shows a real number rather than a bare
// dash, it's just less precise until there's enough production data.
const HEAD_LABEL: Partial<Record<EnterpriseType, string>> = {
  layers: '/ bird (est.)', broilers: '/ bird (est.)',
  cattle_dairy: '/ head (est.)', cattle_beef: '/ head (est.)',
  fish: '/ fish (est.)',
  pigs_breeding: '/ pig', pigs_growfinish: '/ pig',
  rabbit: '/ rabbit', custom_animal: '/ animal',
}

// Every enterprise type gets a real figure here — layers/broilers/beef cattle/
// dairy cattle/fish/crops prefer the specialized per-output-unit metric
// useUnitEconomics computes (needs a weight sample / harvest record to
// exist); until then, and for types with no such metric at all (pigs,
// rabbits, custom animals), this falls back to cost-per-head so the card
// never goes blank.
function primaryUnitCost(type: EnterpriseType, econ: UnitEconomics): { value: number | undefined; unitLabel: string } {
  const fallback = { value: econ.costPerBird, unitLabel: HEAD_LABEL[type] ?? '/ head' }
  switch (type) {
    case 'layers':         return econ.costPerEgg != null ? { value: econ.costPerEgg, unitLabel: '/ egg' } : fallback
    case 'broilers':       return econ.costPerKgMeat != null ? { value: econ.costPerKgMeat, unitLabel: '/ kg' } : fallback
    case 'cattle_beef':    return econ.costPerKgMeat != null ? { value: econ.costPerKgMeat, unitLabel: '/ kg' } : fallback
    case 'cattle_dairy':   return econ.costPerLiterMilk != null ? { value: econ.costPerLiterMilk, unitLabel: '/ liter' } : fallback
    case 'fish':           return econ.costPerKgFish != null ? { value: econ.costPerKgFish, unitLabel: '/ kg (est.)' } : fallback
    case 'crop_annual':
    case 'crop_perennial': return econ.costPerKgHarvest != null ? { value: econ.costPerKgHarvest, unitLabel: '/ kg' } : fallback
    default:               return fallback
  }
}

function UnitCostRow({ enterprise }: { enterprise: EnterpriseInstance }) {
  const econ = useUnitEconomics(enterprise.id, enterprise)
  const { fmt } = useCurrency()

  if (econ.totalExpenses <= 0) {
    return (
      <div className="flex items-center justify-between gap-3 py-2.5">
        <p className="truncate text-sm text-ag-ink">{enterprise.name}</p>
        <p className="text-xs text-appc-faint">No costs recorded yet</p>
      </div>
    )
  }

  const { value, unitLabel } = primaryUnitCost(enterprise.enterpriseType, econ)
  const expected = EXPECTED_CATEGORIES[enterprise.enterpriseType] ?? []
  const missing = expected.filter(c => !econ.categoryTotals[c.category])

  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm text-ag-ink">{enterprise.name}</p>
        <p className="shrink-0 text-sm font-bold tabular-nums text-ag-ink">
          {value != null ? `${fmt(value)} ${unitLabel}` : '—'}
        </p>
      </div>
      {missing.length > 0 && (
        <p className="mt-0.5 flex items-center gap-1 text-xs text-code-amber">
          <AlertTriangle size={11} className="shrink-0" />
          Missing {missing.map(m => m.label).join(', ')} cost{missing.length > 1 ? 's' : ''} — actual cost may be higher
        </p>
      )}
    </div>
  )
}

export function UnitCostCard({ enterprises }: { enterprises: EnterpriseInstance[] }) {
  if (enterprises.length === 0) return null
  return (
    <div className="divide-y divide-ag-border">
      {enterprises.map(e => <UnitCostRow key={e.id} enterprise={e} />)}
    </div>
  )
}

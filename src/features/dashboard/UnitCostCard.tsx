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

// Every enterprise type gets a real figure here — layers/broilers/cattle_dairy/
// fish/crops use the specialized per-output-unit metric useUnitEconomics
// already computes; everything else (beef cattle, pigs, rabbits, custom
// animals) falls back to cost-per-head, since there's no weight/yield
// tracking for those types yet to divide by instead.
function primaryUnitCost(type: EnterpriseType, econ: UnitEconomics): { value: number | undefined; unitLabel: string } {
  switch (type) {
    case 'layers':          return { value: econ.costPerEgg,      unitLabel: '/ egg' }
    case 'broilers':        return { value: econ.costPerKgMeat,   unitLabel: '/ kg' }
    case 'cattle_dairy':    return { value: econ.costPerLiterMilk, unitLabel: '/ liter' }
    case 'fish':            return { value: econ.costPerKgFish,   unitLabel: '/ kg (est.)' }
    case 'crop_annual':
    case 'crop_perennial':  return { value: econ.costPerKgHarvest, unitLabel: '/ kg' }
    case 'cattle_beef':     return { value: econ.costPerBird,     unitLabel: '/ head' }
    case 'pigs_breeding':
    case 'pigs_growfinish': return { value: econ.costPerBird,     unitLabel: '/ pig' }
    case 'rabbit':          return { value: econ.costPerBird,     unitLabel: '/ rabbit' }
    case 'custom_animal':   return { value: econ.costPerBird,     unitLabel: '/ animal' }
    default:                return { value: econ.costPerBird,     unitLabel: '/ head' }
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

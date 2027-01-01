import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { AlertTriangle } from 'lucide-react'
import { useBudgetVsActual } from '../../core/database/hooks/use-financial-budgets'
import { useCurrency } from '../../shared/hooks/useCurrency'
import type { FinancialCategory } from '../../shared/types'

const CATEGORY_LABEL: Partial<Record<FinancialCategory, string>> = {
  feed: 'Feed', labor: 'Labor', medication: 'Medication', transport: 'Transport',
  utilities: 'Utilities', rent: 'Rent', insurance: 'Insurance', equipment: 'Equipment',
  fuel: 'Fuel', administrative: 'Admin', other: 'Other',
}

/** Shows only budget categories at risk (warning/exceeded) — an org with no
 *  budgets set, or safely under every budget, sees nothing rather than an
 *  empty "all good" card taking up space. */
export function BudgetWidget({ orgId }: { orgId: string }) {
  const navigate = useNavigate()
  const { fmt } = useCurrency()
  const month = format(new Date(), 'yyyy-MM')
  const budgetVsActual = useBudgetVsActual(orgId, month)

  const atRisk = (budgetVsActual ?? []).filter(b => b.status !== 'ok')
  if (atRisk.length === 0) return null

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-gray-900">Budget Watch</h2>
        <button onClick={() => navigate('/financials/budget')} className="text-xs font-semibold text-primary-600 hover:underline">
          Details →
        </button>
      </div>
      <div className="space-y-3">
        {atRisk.map(b => (
          <div key={b.category}>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="flex items-center gap-1.5 text-sm text-gray-700">
                {b.status === 'exceeded' && <AlertTriangle size={13} className="text-code-coral shrink-0" />}
                {CATEGORY_LABEL[b.category] ?? b.category}
              </span>
              <span className={`text-xs font-semibold tabular-nums ${b.status === 'exceeded' ? 'text-code-coral' : 'text-code-amber'}`}>
                {fmt(b.actualCents / 100)} / {fmt(b.budgetCents / 100)}
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${b.status === 'exceeded' ? 'bg-code-coral' : 'bg-code-amber'}`}
                style={{ width: `${Math.min(100, b.pct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

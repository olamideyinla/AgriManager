import { useLiveQuery } from 'dexie-react-hooks'
import { differenceInDays, parseISO } from 'date-fns'
import { db } from '../db'

export interface AccountsReceivableSummary {
  totalOutstanding: number
  count: number
  /** Standard net-30 convention — the AccountsReceivable page itself only
   *  visually flags 90+ days as "red", but that's a display nuance; 30 days
   *  is the more common meaning of "overdue" for a dashboard count. */
  overdueCount: number
  overdueTotal: number
}

/** Outstanding credit sales (unpaid income transactions) for an org — same
 *  definition AccountsReceivable.tsx uses: income transactions still marked
 *  paymentMethod 'credit'. */
export function useAccountsReceivableSummary(orgId: string | undefined): AccountsReceivableSummary | undefined {
  return useLiveQuery(async () => {
    if (!orgId) return undefined
    const creditTxns = await db.financialTransactions
      .where('organizationId').equals(orgId)
      .filter(t => t.type === 'income' && t.paymentMethod === 'credit')
      .toArray()

    const today = new Date()
    let overdueCount = 0
    let overdueTotal = 0
    for (const t of creditTxns) {
      if (differenceInDays(today, parseISO(t.date)) > 30) {
        overdueCount++
        overdueTotal += t.amount
      }
    }

    return {
      totalOutstanding: creditTxns.reduce((s, t) => s + t.amount, 0),
      count: creditTxns.length,
      overdueCount,
      overdueTotal,
    }
  }, [orgId])
}

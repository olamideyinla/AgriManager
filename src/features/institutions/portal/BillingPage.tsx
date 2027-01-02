import { useEffect, useState } from 'react'
import { Loader2, Receipt, ChevronDown, ChevronUp } from 'lucide-react'
import { useInstitutionStore } from '../../../stores/institution-store'
import { institutionSupabase } from '../../../core/config/supabase-institution'
import type { InstitutionInvoice, InstitutionInvoiceLineItem, InstitutionInvoiceStatus, EntitlementTier } from '../../../shared/types/institution'

const INVOICE_BADGE: Record<InstitutionInvoiceStatus, string> = {
  issued:    'bg-amber-100 text-amber-700',
  paid:      'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600',
}

function mapInvoiceRow(row: Record<string, unknown>): InstitutionInvoice {
  return {
    id:               row.id as string,
    institutionId:    row.institution_id as string,
    periodStart:      row.period_start as string,
    periodEnd:        row.period_end as string,
    currency:         row.currency as string,
    totalAmount:      Number(row.total_amount),
    status:           row.status as InstitutionInvoiceStatus,
    paymentReference: row.payment_reference as string | null,
    notes:            row.notes as string | null,
    issuedAt:         row.issued_at as string,
    paidAt:           row.paid_at as string | null,
    createdAt:        row.created_at as string,
    updatedAt:        row.updated_at as string,
  }
}

function mapLineItemRow(row: Record<string, unknown>): InstitutionInvoiceLineItem {
  return {
    id:                     row.id as string,
    invoiceId:              row.invoice_id as string,
    institutionId:          row.institution_id as string,
    sponsoredEntitlementId: row.sponsored_entitlement_id as string | null,
    organizationName:       row.organization_name as string,
    tier:                   row.tier as EntitlementTier,
    activeDays:             row.active_days as number,
    dailyRate:              Number(row.daily_rate),
    amount:                 Number(row.amount),
    createdAt:              row.created_at as string,
  }
}

export default function BillingPage() {
  const institution = useInstitutionStore(s => s.institution)

  const [invoices, setInvoices] = useState<InstitutionInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [lineItemsById, setLineItemsById] = useState<Map<string, InstitutionInvoiceLineItem[]>>(new Map())

  useEffect(() => {
    if (!institution) return
    void (async () => {
      setLoading(true)
      const { data } = await institutionSupabase
        .from('institution_invoices')
        .select('*')
        .eq('institution_id', institution.id)
        .order('created_at', { ascending: false })
      setInvoices((data ?? []).map(r => mapInvoiceRow(r as Record<string, unknown>)))
      setLoading(false)
    })()
  }, [institution])

  const toggle = async (invoiceId: string) => {
    if (expandedId === invoiceId) { setExpandedId(null); return }
    setExpandedId(invoiceId)
    if (lineItemsById.has(invoiceId)) return
    const { data } = await institutionSupabase
      .from('institution_invoice_line_items')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: true })
    setLineItemsById(prev => new Map(prev).set(invoiceId, (data ?? []).map(r => mapLineItemRow(r as Record<string, unknown>))))
  }

  if (!institution) return null

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-bold text-gray-900 text-lg">Billing</h1>
        <p className="text-sm text-gray-500">Invoices for your sponsored farmer licences.</p>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
      ) : invoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
          <Receipt size={36} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium mb-1">No invoices yet</p>
          <p className="text-sm text-gray-400">Invoices are issued periodically based on your active sponsorships.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="divide-y divide-gray-50">
            {invoices.map(inv => {
              const isOpen = expandedId === inv.id
              const lineItems = lineItemsById.get(inv.id)
              return (
                <div key={inv.id} className="py-3">
                  <button onClick={() => void toggle(inv.id)} className="w-full flex items-center justify-between gap-3 text-left">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{inv.currency} {inv.totalAmount.toFixed(2)}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(inv.periodStart).toLocaleDateString()} – {new Date(inv.periodEnd).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${INVOICE_BADGE[inv.status]}`}>{inv.status}</span>
                      {isOpen ? <ChevronUp size={14} className="text-gray-300" /> : <ChevronDown size={14} className="text-gray-300" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="mt-3 space-y-2">
                      {!lineItems ? (
                        <div className="py-3 flex justify-center"><Loader2 size={16} className="animate-spin text-gray-300" /></div>
                      ) : (
                        <div className="border border-gray-100 rounded-xl overflow-hidden divide-y divide-gray-50">
                          {lineItems.map(li => (
                            <div key={li.id} className="px-3 py-2 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-gray-800 truncate">{li.organizationName}</p>
                                <p className="text-xs text-gray-400">{li.tier.toUpperCase()} · {li.activeDays} days @ {li.dailyRate.toFixed(4)}/day</p>
                              </div>
                              <p className="text-sm font-semibold text-gray-900 flex-shrink-0">{li.amount.toFixed(2)}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      {inv.status === 'paid' && inv.paymentReference && (
                        <p className="text-xs text-gray-400">Paid · ref: {inv.paymentReference}</p>
                      )}
                      {inv.notes && <p className="text-xs text-gray-400">{inv.notes}</p>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

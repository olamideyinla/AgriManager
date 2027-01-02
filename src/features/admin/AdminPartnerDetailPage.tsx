import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, RefreshCw, CheckCircle, DollarSign, Save, Loader2, Star, Link2, Download } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { CURRENCY_MAP } from '../../core/config/currencies'
import { useAdminAuditLog } from '../../core/database/hooks/useAdminAuditLog'
import { arrayToCsv, downloadCsv } from '../../core/services/export-csv'
import { mapPartnerReferralRow, mapPartnerCommissionRow, mapPartnerPayoutRow } from '../partners/lib/mappers'
import type { PartnerCommission, PartnerPayout, PartnerReferral, ReferralStatus, PartnerStatus } from '../../shared/types/partner'

interface PartnerRow {
  id: string
  user_id: string
  full_name: string
  email: string
  phone: string | null
  country: string
  territory: string | null
  referral_code: string | null
  status: PartnerStatus
  tier: string
  notes: string | null
  payment_method: string | null
  payment_details: string | null
  created_at: string
  partner_type: string
  parent_partner_id: string | null
  recruitment_code: string | null
  recruited_by_code: string | null
}

const STATUS_COLORS: Record<PartnerStatus, string> = {
  pending:   'bg-amber-100 text-amber-700',
  approved:  'bg-green-100 text-green-700',
  suspended: 'bg-orange-100 text-orange-700',
  rejected:  'bg-red-100 text-red-700',
}

const REFERRAL_STATUS_COLORS: Record<ReferralStatus, string> = {
  signup:    'bg-blue-100 text-blue-700',
  trial:     'bg-amber-100 text-amber-700',
  converted: 'bg-green-100 text-green-700',
  churned:   'bg-red-100 text-red-700',
}

// Paystack always settles in NGN regardless of the partner's or referred org's
// displayed local currency (see the earlier currency-charging fix), so the
// NG price is the real amount an admin should expect here. Read live from
// CURRENCY_MAP rather than a second hardcoded number — the last hardcoded
// copy of this went stale after a price increase and silently halved
// commissions for months.
const PLAN_TYPES: { value: string; label: string; defaultAmount: number }[] = [
  { value: 'pro_monthly', label: 'Pro Monthly', defaultAmount: CURRENCY_MAP.NG.pro.monthly },
  { value: 'pro_annual',  label: 'Pro Annual',  defaultAmount: CURRENCY_MAP.NG.pro.annual },
]

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function AdminPartnerDetailPage() {
  const { id }   = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { logAdminAction } = useAdminAuditLog()

  const [partner,     setPartner]     = useState<PartnerRow | null>(null)
  const [referrals,   setReferrals]   = useState<PartnerReferral[]>([])
  const [commissions, setCommissions] = useState<PartnerCommission[]>([])
  const [payouts,     setPayouts]     = useState<PartnerPayout[]>([])
  const [loading,     setLoading]     = useState(true)
  const [tab,         setTab]         = useState<'referrals' | 'commissions' | 'payouts' | 'network'>('referrals')
  const [promoting,   setPromoting]   = useState(false)
  const [linking,     setLinking]     = useState(false)
  const [actionMsg,   setActionMsg]   = useState<string | null>(null)
  const [subPartners, setSubPartners] = useState<PartnerRow[]>([])
  const [notes,       setNotes]       = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [updating,    setUpdating]    = useState<string | null>(null)
  const [refreshKey,  setRefreshKey]  = useState(0)

  useEffect(() => {
    if (!id) return
    setLoading(true)

    Promise.all([
      supabase.from('partners').select('*').eq('id', id).single(),
      supabase.from('partner_referrals').select('*').eq('partner_id', id).order('created_at', { ascending: false }),
      supabase.from('partner_commissions').select('*').eq('partner_id', id).order('created_at', { ascending: false }),
      supabase.from('partner_payouts').select('*').eq('partner_id', id).order('requested_at', { ascending: false }),
    ]).then(([pRes, rRes, cRes, payRes]) => {
      if (pRes.data) {
        const row = pRes.data as PartnerRow
        setPartner(row)
        setNotes(row.notes ?? '')
      }
      setReferrals((rRes.data ?? []).map(mapPartnerReferralRow))
      setCommissions((cRes.data ?? []).map(mapPartnerCommissionRow))
      setPayouts((payRes.data ?? []).map(mapPartnerPayoutRow))
      setLoading(false)
    })
  }, [id, refreshKey])

  // Fetch sub-partners when partner_type = 'super'
  useEffect(() => {
    if (!partner || partner.partner_type !== 'super') return
    supabase
      .from('partners')
      .select('*')
      .eq('parent_partner_id', partner.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setSubPartners((data as PartnerRow[]) ?? []))
  }, [partner])

  const promoteToSuper = async () => {
    if (!partner) return
    setPromoting(true)
    setActionMsg(null)
    const { error } = await supabase
      .from('partners')
      .update({ partner_type: 'super' })
      .eq('id', partner.id)
    if (error) {
      setActionMsg(`Error: ${error.message}`)
    } else {
      setActionMsg('Promoted to Super Partner. Recruitment code generated.')
      setRefreshKey(k => k + 1)
      await logAdminAction('partners', partner.id, 'promote', `Promoted ${partner.full_name} to Super Partner`)
    }
    setPromoting(false)
  }

  const resolveAndSetParent = async () => {
    if (!partner?.recruited_by_code) return
    setLinking(true)
    setActionMsg(null)
    // Look up by recruitment_code first, then referral_code
    let recruiterId: string | null = null
    const { data: byRecruit } = await supabase
      .from('partners')
      .select('id')
      .eq('recruitment_code', partner.recruited_by_code)
      .maybeSingle()
    if (byRecruit) {
      recruiterId = (byRecruit as { id: string }).id
    } else {
      const { data: byRef } = await supabase
        .from('partners')
        .select('id')
        .eq('referral_code', partner.recruited_by_code)
        .maybeSingle()
      if (byRef) recruiterId = (byRef as { id: string }).id
    }
    if (!recruiterId) {
      setActionMsg(`No partner found with code "${partner.recruited_by_code}"`)
    } else {
      const { error } = await supabase
        .from('partners')
        .update({ parent_partner_id: recruiterId })
        .eq('id', partner.id)
      if (error) {
        setActionMsg(`Error: ${error.message}`)
      } else {
        setActionMsg('Linked to recruiter successfully.')
        setRefreshKey(k => k + 1)
        await logAdminAction('partners', partner.id, 'link', `Linked ${partner.full_name} to recruiter code "${partner.recruited_by_code}"`)
      }
    }
    setLinking(false)
  }

  const saveNotes = async () => {
    if (!partner) return
    setSavingNotes(true)
    await supabase.from('partners').update({ notes, updated_at: new Date().toISOString() }).eq('id', partner.id)
    await logAdminAction('partners', partner.id, 'update', `Updated notes for ${partner.full_name}`)
    setSavingNotes(false)
  }

  const markReferralConverted = async (refId: string, planType: string, subscriptionAmount: number) => {
    setUpdating(refId)
    const { error } = await supabase
      .from('partner_referrals')
      .update({
        status: 'converted',
        plan_type: planType,
        subscription_amount: subscriptionAmount,
        converted_at: new Date().toISOString(),
      })
      .eq('id', refId)
    if (!error) {
      setRefreshKey(k => k + 1)
      await logAdminAction('partner_referrals', refId, 'status_change', `Marked referral converted (${planType}, ${subscriptionAmount})`)
    }
    setUpdating(null)
  }

  const approveCommission = async (commId: string) => {
    setUpdating(commId)
    await supabase.from('partner_commissions').update({ status: 'approved' }).eq('id', commId)
    setCommissions(prev => prev.map(c => c.id === commId ? { ...c, status: 'approved' as const } : c))
    await logAdminAction('partner_commissions', commId, 'approve', `Approved commission ${commId}`)
    setUpdating(null)
  }

  const markCommissionPaid = async (commId: string) => {
    setUpdating(commId)
    await supabase.from('partner_commissions').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', commId)
    setCommissions(prev => prev.map(c => c.id === commId ? { ...c, status: 'paid' as const } : c))
    await logAdminAction('partner_commissions', commId, 'mark_paid', `Marked commission ${commId} paid`)
    setUpdating(null)
  }

  const markPayoutPaid = async (payoutId: string, reference: string) => {
    setUpdating(payoutId)
    await supabase
      .from('partner_payouts')
      .update({ status: 'paid', paid_at: new Date().toISOString(), payment_reference: reference })
      .eq('id', payoutId)
    setPayouts(prev => prev.map(p => p.id === payoutId ? { ...p, status: 'paid' as const, paymentReference: reference } : p))
    await logAdminAction('partner_payouts', payoutId, 'mark_paid', `Marked payout ${payoutId} paid (ref: ${reference})`)
    setUpdating(null)
  }

  const exportCommissionsCsv = () => {
    if (!partner) return
    const headers = ['Period', 'Type', 'Amount', 'Rate', 'Currency', 'Status', 'Created At']
    const rows = commissions.map(c => [c.period, c.commissionType, String(c.amount), String(c.rate), c.currency, c.status, c.createdAt])
    downloadCsv(`${partner.full_name}-commissions.csv`, arrayToCsv(headers, rows))
  }

  const exportReferralsCsv = () => {
    if (!partner) return
    const headers = ['Email', 'Status', 'Plan Type', 'Subscription Amount', 'Converted At', 'Created At']
    const rows = referrals.map(r => [r.referredEmail ?? '', r.status, r.planType ?? '', String(r.subscriptionAmount ?? ''), r.convertedAt ?? '', r.createdAt])
    downloadCsv(`${partner.full_name}-referrals.csv`, arrayToCsv(headers, rows))
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-gray-50 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (!partner) {
    return (
      <div className="min-h-dvh bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Partner not found.</p>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Header */}
      <header className="bg-primary-700 text-white px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate('/admin/partners')} className="text-white/70 hover:text-white">
            <ChevronLeft size={22} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-base truncate">{partner.full_name}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[partner.status]}`}>
                {partner.status}
              </span>
              <span className="text-xs text-primary-300">{partner.country}{partner.territory ? ` · ${partner.territory}` : ''}</span>
            </div>
          </div>
          <button onClick={() => setRefreshKey(k => k + 1)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white">
            <RefreshCw size={15} />
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-3xl mx-auto flex -mb-px mt-2 overflow-x-auto scrollbar-hide">
          {([
            'referrals', 'commissions', 'payouts',
            ...(partner.partner_type === 'super' ? ['network'] : []),
          ] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t as typeof tab)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 capitalize transition-colors whitespace-nowrap ${
                tab === t ? 'border-white text-white' : 'border-transparent text-white/60 hover:text-white/80'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Profile card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm text-sm space-y-2">
          {[
            { label: 'Email',        value: partner.email },
            { label: 'Phone',        value: partner.phone ?? '—' },
            { label: 'Ref Code',     value: partner.referral_code ?? 'Not generated yet' },
            { label: 'Tier',         value: partner.tier },
            { label: 'Joined',       value: fmt(partner.created_at) },
            { label: 'Type',         value: partner.partner_type === 'super' ? '★ Super Partner' : 'Standard' },
            { label: 'Recruit Code', value: partner.recruitment_code ?? '—' },
            { label: 'Recruited By', value: partner.recruited_by_code ?? '—' },
          ].map(row => (
            <div key={row.label} className="flex items-center gap-2">
              <span className="text-gray-400 w-24 flex-shrink-0 text-xs">{row.label}</span>
              <span className={`font-medium text-xs truncate ${row.label === 'Type' && partner.partner_type === 'super' ? 'text-purple-700' : 'text-gray-800'}`}>
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {/* Actions */}
        {(partner.status === 'approved' && partner.partner_type === 'standard') || (partner.recruited_by_code && !partner.parent_partner_id) ? (
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-2">
            <p className="text-xs font-semibold text-gray-700 mb-3">Partner Actions</p>
            {partner.status === 'approved' && partner.partner_type === 'standard' && (
              <button
                onClick={() => void promoteToSuper()}
                disabled={promoting}
                className="flex items-center gap-2 text-sm font-semibold text-purple-600 hover:text-purple-700 disabled:opacity-60"
              >
                {promoting ? <Loader2 size={14} className="animate-spin" /> : <Star size={14} />}
                Promote to Super Partner
              </button>
            )}
            {partner.recruited_by_code && !partner.parent_partner_id && (
              <button
                onClick={() => void resolveAndSetParent()}
                disabled={linking}
                className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-60"
              >
                {linking ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
                Link to recruiter: {partner.recruited_by_code}
              </button>
            )}
            {actionMsg && (
              <p className={`text-xs mt-1 ${actionMsg.startsWith('Error') || actionMsg.startsWith('No partner') ? 'text-red-600' : 'text-green-700'}`}>
                {actionMsg}
              </p>
            )}
          </div>
        ) : null}

        {/* Notes */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-gray-700 mb-2">Admin Notes</p>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-primary-400"
            placeholder="Internal notes about this partner…"
          />
          <button
            onClick={() => void saveNotes()}
            disabled={savingNotes}
            className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 disabled:opacity-60"
          >
            {savingNotes ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            Save notes
          </button>
        </div>

        {/* ── Referrals tab ── */}
        {tab === 'referrals' && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 text-sm">Referrals ({referrals.length})</h2>
              {referrals.length > 0 && (
                <button onClick={exportReferralsCsv} className="text-gray-400 hover:text-primary-600" title="Export CSV">
                  <Download size={15} />
                </button>
              )}
            </div>
            {referrals.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500">No referrals yet.</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {referrals.map(r => (
                  <ReferralAdminRow
                    key={r.id}
                    referral={r}
                    isUpdating={updating === r.id}
                    onMarkConverted={markReferralConverted}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Commissions tab ── */}
        {tab === 'commissions' && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 text-sm">
                Commissions ({commissions.length}) · Total: ${commissions.reduce((s, c) => s + c.amount, 0).toFixed(2)}
              </h2>
              {commissions.length > 0 && (
                <button onClick={exportCommissionsCsv} className="text-gray-400 hover:text-primary-600" title="Export CSV">
                  <Download size={15} />
                </button>
              )}
            </div>
            {commissions.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500">No commissions yet.</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {commissions.map(c => (
                  <div key={c.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800">
                        {c.currency} {c.amount.toFixed(2)}
                        <span className="text-xs font-normal text-gray-400 ml-1">({(c.rate * 100).toFixed(0)}%)</span>
                      </p>
                      <p className="text-xs text-gray-400">{c.period} · {c.commissionType} · {fmt(c.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                        c.status === 'paid' ? 'bg-green-100 text-green-700' :
                        c.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {c.status}
                      </span>
                      {c.status === 'pending' && (
                        <button
                          onClick={() => void approveCommission(c.id)}
                          disabled={updating === c.id}
                          className="flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline disabled:opacity-50"
                        >
                          {updating === c.id ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle size={11} />}
                          Approve
                        </button>
                      )}
                      {c.status === 'approved' && (
                        <button
                          onClick={() => void markCommissionPaid(c.id)}
                          disabled={updating === c.id}
                          className="flex items-center gap-1 text-xs text-green-600 font-medium hover:underline disabled:opacity-50"
                        >
                          {updating === c.id ? <Loader2 size={11} className="animate-spin" /> : <DollarSign size={11} />}
                          Mark Paid
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Network tab ── */}
        {tab === 'network' && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 text-sm">Sub-Partners ({subPartners.length})</h2>
            </div>
            {subPartners.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500">No sub-partners recruited yet.</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {subPartners.map(s => (
                  <div
                    key={s.id}
                    className="px-4 py-3.5 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => navigate(`/admin/partners/${s.id}`)}
                  >
                    <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {s.full_name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{s.full_name}</p>
                      <p className="text-xs text-gray-400">{s.country}{s.territory ? ` · ${s.territory}` : ''} · {fmt(s.created_at)}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[s.status]}`}>
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Payouts tab ── */}
        {tab === 'payouts' && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 text-sm">Payouts ({payouts.length})</h2>
            </div>
            {payouts.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500">No payout requests yet.</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {payouts.map(p => (
                  <PayoutAdminRow
                    key={p.id}
                    payout={p}
                    isUpdating={updating === p.id}
                    onMarkPaid={markPayoutPaid}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ReferralAdminRow({
  referral, isUpdating, onMarkConverted,
}: {
  referral: PartnerReferral
  isUpdating: boolean
  onMarkConverted: (id: string, planType: string, subscriptionAmount: number) => void
}) {
  const defaultPlan   = PLAN_TYPES[0]
  const [planType,    setPlanType]    = useState(defaultPlan.value)
  const [amount,      setAmount]      = useState<string>(String(defaultPlan.defaultAmount))
  const [showConvert, setShowConvert] = useState(false)

  const commissionRate    = 0.20
  const parsedAmount      = parseFloat(amount) || 0
  const commissionPreview = Math.round(parsedAmount * commissionRate).toLocaleString()

  const handlePlanChange = (value: string) => {
    setPlanType(value)
    const plan = PLAN_TYPES.find(p => p.value === value)
    if (plan) setAmount(String(plan.defaultAmount))
  }

  const handleConfirm = () => {
    if (parsedAmount <= 0) return
    onMarkConverted(referral.id, planType, parsedAmount)
  }

  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-800 truncate">{referral.referredEmail ?? 'Anonymous'}</p>
          <p className="text-xs text-gray-400">{new Date(referral.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${REFERRAL_STATUS_COLORS[referral.status]}`}>
          {referral.status}
        </span>
      </div>

      {referral.status !== 'converted' && referral.status !== 'churned' && (
        <>
          {!showConvert ? (
            <button
              onClick={() => setShowConvert(true)}
              className="text-xs text-green-600 font-medium hover:underline"
            >
              Mark as Converted
            </button>
          ) : (
            <div className="space-y-2 mt-2">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Plan selector */}
                <select
                  value={planType}
                  onChange={e => handlePlanChange(e.target.value)}
                  className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none"
                >
                  {PLAN_TYPES.map(p => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>

                {/* Subscription amount paid */}
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-500">₦</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    min="0"
                    step="1"
                    placeholder="Amount paid"
                    className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none w-28"
                  />
                </div>

                <button
                  onClick={handleConfirm}
                  disabled={isUpdating || parsedAmount <= 0}
                  className="flex items-center gap-1 bg-green-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-green-700 disabled:opacity-60"
                >
                  {isUpdating ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle size={11} />}
                  Confirm
                </button>
                <button onClick={() => setShowConvert(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
              </div>

              {/* Commission preview */}
              {parsedAmount > 0 && (
                <p className="text-xs text-green-700 bg-green-50 rounded-lg px-2.5 py-1.5">
                  Commission: ₦{Number(amount).toLocaleString()} × 20% = <strong>₦{commissionPreview}</strong>
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function PayoutAdminRow({
  payout, isUpdating, onMarkPaid,
}: {
  payout: PartnerPayout
  isUpdating: boolean
  onMarkPaid: (id: string, reference: string) => void
}) {
  const [reference,   setReference]   = useState('')
  const [showPay, setShowPay] = useState(false)

  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div>
          <p className="text-sm font-semibold text-gray-800">${payout.totalAmount.toFixed(2)} · {payout.period}</p>
          <p className="text-xs text-gray-400">
            Requested {new Date(payout.requestedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize flex-shrink-0 ${
          payout.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
        }`}>
          {payout.status}
        </span>
      </div>

      {payout.status !== 'paid' && (
        <>
          {!showPay ? (
            <button onClick={() => setShowPay(true)} className="text-xs text-green-600 font-medium hover:underline">
              Mark as Paid
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={reference}
                onChange={e => setReference(e.target.value)}
                placeholder="Payment reference"
                className="flex-1 text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none min-w-0"
              />
              <button
                onClick={() => onMarkPaid(payout.id, reference)}
                disabled={isUpdating}
                className="flex items-center gap-1 bg-green-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-green-700 disabled:opacity-60 whitespace-nowrap"
              >
                {isUpdating ? <Loader2 size={11} className="animate-spin" /> : <DollarSign size={11} />}
                Paid
              </button>
              <button onClick={() => setShowPay(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/**
 * AdminUserReferralsPage — visibility + payout handling for the farmer referral
 * program (migration 060). Conversion itself is automatic (verify-subscription-
 * payment), so unlike the Partner admin pages there's no "mark converted" action
 * here — just a read-only referrals list and a payouts queue to mark paid.
 */

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, LogOut, Users, TrendingUp, DollarSign, Loader2, Download } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'
import { useAdminAuditLog } from '../../core/database/hooks/useAdminAuditLog'
import { arrayToCsv, downloadCsv } from '../../core/services/export-csv'
import type { UserReferral, UserReferralPayout } from '../../shared/types/user-referral'

interface ReferrerInfo {
  full_name: string
  email: string | null
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const STATUS_COLORS: Record<string, string> = {
  signup:    'bg-blue-100 text-blue-700',
  converted: 'bg-green-100 text-green-700',
  churned:   'bg-red-100 text-red-700',
}

function PayoutAdminRow({
  payout, referrer, isUpdating, onMarkPaid,
}: {
  payout: UserReferralPayout
  referrer: ReferrerInfo | undefined
  isUpdating: boolean
  onMarkPaid: (id: string, reference: string) => void
}) {
  const [reference, setReference] = useState('')
  const [showPay, setShowPay] = useState(false)

  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-800 truncate">
            {referrer?.full_name ?? 'Unknown user'} — ${payout.total_amount.toFixed(2)} · {payout.period}
          </p>
          <p className="text-xs text-gray-400">Requested {formatDate(payout.requested_at)}</p>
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

export default function AdminUserReferralsPage() {
  const navigate = useNavigate()
  const signOut = useAuthStore(s => s.signOut)
  const { logAdminAction } = useAdminAuditLog()

  const [referrals, setReferrals] = useState<UserReferral[]>([])
  const [payouts, setPayouts] = useState<UserReferralPayout[]>([])
  const [referrers, setReferrers] = useState<Record<string, ReferrerInfo>>({})
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      const [refRes, payoutRes] = await Promise.all([
        supabase.from('user_referrals').select('*').order('created_at', { ascending: false }),
        supabase.from('user_referral_payouts').select('*').order('requested_at', { ascending: false }),
      ])
      const refs = (refRes.data ?? []) as UserReferral[]
      const pays = (payoutRes.data ?? []) as UserReferralPayout[]
      setReferrals(refs)
      setPayouts(pays)

      const referrerIds = [...new Set([...refs.map(r => r.referrer_user_id), ...pays.map(p => p.referrer_user_id)])]
      if (referrerIds.length) {
        const { data: users } = await supabase.from('app_users').select('id, full_name, email').in('id', referrerIds)
        const map: Record<string, ReferrerInfo> = {}
        for (const u of (users ?? []) as { id: string; full_name: string; email: string | null }[]) {
          map[u.id] = { full_name: u.full_name, email: u.email }
        }
        setReferrers(map)
      }
      setLoading(false)
    }
    void fetchData()
  }, [refreshKey])

  const markPayoutPaid = async (payoutId: string, reference: string) => {
    setUpdating(payoutId)
    await supabase
      .from('user_referral_payouts')
      .update({ status: 'paid', paid_at: new Date().toISOString(), payment_reference: reference })
      .eq('id', payoutId)
    setPayouts(prev => prev.map(p => p.id === payoutId ? { ...p, status: 'paid', payment_reference: reference } : p))
    await logAdminAction('user_referral_payouts', payoutId, 'mark_paid', `Marked farmer-referral payout ${payoutId} paid (ref: ${reference})`)
    setUpdating(null)
  }

  const exportReferralsCsv = () => {
    const headers = ['Referrer', 'Referred Email', 'Status', 'Plan Type', 'Subscription Amount', 'Converted At', 'Created At']
    const rows = referrals.map(r => [
      referrers[r.referrer_user_id]?.full_name ?? r.referrer_user_id, r.referred_email ?? '',
      r.status, r.plan_type ?? '', String(r.subscription_amount ?? ''), r.converted_at ?? '', r.created_at,
    ])
    downloadCsv(`farmer-referrals-${new Date().toISOString().split('T')[0]}.csv`, arrayToCsv(headers, rows))
  }

  const stats = {
    totalReferrers: new Set(referrals.map(r => r.referrer_user_id)).size,
    totalReferred: referrals.length,
    converted: referrals.filter(r => r.status === 'converted').length,
    pendingPayout: payouts.filter(p => p.status !== 'paid').reduce((s, p) => s + p.total_amount, 0),
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white text-sm">
            ← Admin
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg">Referrals</h1>
            <p className="text-xs text-primary-200">Farmer-to-farmer referral program</p>
          </div>
          <button onClick={exportReferralsCsv} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Export CSV">
            <Download size={16} />
          </button>
          <button onClick={() => setRefreshKey(k => k + 1)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Refresh">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => void signOut()} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white" title="Sign out">
            <LogOut size={16} />
          </button>
        </div>

        <div className="max-w-3xl mx-auto flex gap-0 -mb-px overflow-x-auto scrollbar-hide">
          <button onClick={() => navigate('/admin')}              className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Contacts</button>
          <button onClick={() => navigate('/admin/users')}        className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Users</button>
          <button onClick={() => navigate('/admin/partners')}     className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Partners</button>
          <button onClick={() => navigate('/admin/performance')}  className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Performance</button>
          <div className="px-4 py-2.5 text-sm font-semibold border-b-2 border-white text-white whitespace-nowrap">Referrals</div>
          <button onClick={() => navigate('/admin/partner-enquiries')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Enquiries</button>
          <button onClick={() => navigate('/admin/partner-agreements')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Agreements</button>
          <button onClick={() => navigate('/admin/institutions')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Institutions</button>
          <button onClick={() => navigate('/admin/audit-log')} className="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-white/60 hover:text-white/80 whitespace-nowrap">Audit Log</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Referrers',       value: stats.totalReferrers, icon: <Users size={15} /> },
            { label: 'Total Referred',  value: stats.totalReferred,  icon: <TrendingUp size={15} /> },
            { label: 'Converted',       value: stats.converted,      icon: <TrendingUp size={15} /> },
            { label: 'Pending Payout',  value: `$${stats.pendingPayout.toFixed(2)}`, icon: <DollarSign size={15} /> },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
              <div className="text-primary-600 flex justify-center mb-1">{s.icon}</div>
              <p className="text-xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Payouts */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm">Payouts</h2>
          </div>
          {loading ? (
            <div className="py-10 text-center">
              <div className="w-5 h-5 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto" />
            </div>
          ) : payouts.length === 0 ? (
            <div className="py-10 text-center">
              <DollarSign size={32} className="text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No payout requests yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {payouts.map(p => (
                <PayoutAdminRow
                  key={p.id}
                  payout={p}
                  referrer={referrers[p.referrer_user_id]}
                  isUpdating={updating === p.id}
                  onMarkPaid={(id, ref) => void markPayoutPaid(id, ref)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Referrals (read-only) */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm">Referrals</h2>
          </div>
          {loading ? (
            <div className="py-10 text-center">
              <div className="w-5 h-5 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto" />
            </div>
          ) : referrals.length === 0 ? (
            <div className="py-10 text-center">
              <Users size={32} className="text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No referrals yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {referrals.map(r => (
                <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {referrers[r.referrer_user_id]?.full_name ?? 'Unknown'} → {r.referred_email ?? 'Anonymous signup'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {formatDate(r.created_at)}
                      {r.subscription_amount != null && ` · $${r.subscription_amount.toFixed(2)} ${r.plan_type ?? ''}`}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 capitalize ${STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

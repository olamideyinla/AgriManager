import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Copy, Share2, CheckCircle, Users, TrendingUp, DollarSign, Loader2 } from 'lucide-react'
import { useAuthStore } from '../../stores/auth-store'
import { supabase } from '../../core/config/supabase'
import type { UserReferral, UserReferralCommission, UserReferralPayout } from '../../shared/types/user-referral'

const BASE_URL = 'https://www.agrimanagerx.com'
const MIN_PAYOUT = 20

const STATUS_COLORS: Record<string, string> = {
  signup:    'bg-blue-100 text-blue-700',
  converted: 'bg-green-100 text-green-700',
  churned:   'bg-red-100 text-red-700',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function ReferralsPage() {
  const navigate = useNavigate()
  const userId = useAuthStore(s => s.user?.id)

  const [referralCode, setReferralCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [referrals, setReferrals] = useState<UserReferral[]>([])
  const [commissions, setCommissions] = useState<UserReferralCommission[]>([])
  const [payouts, setPayouts] = useState<UserReferralPayout[]>([])
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState(false)
  const [payoutMsg, setPayoutMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return

    const fetchData = async () => {
      setLoading(true)
      const [userRes, refRes, commRes, payoutRes] = await Promise.all([
        supabase.from('app_users').select('referral_code').eq('id', userId).single(),
        supabase.from('user_referrals').select('*').eq('referrer_user_id', userId).order('created_at', { ascending: false }),
        supabase.from('user_referral_commissions').select('*').eq('referrer_user_id', userId).order('created_at', { ascending: false }),
        supabase.from('user_referral_payouts').select('*').eq('referrer_user_id', userId).order('requested_at', { ascending: false }),
      ])

      setReferralCode((userRes.data as { referral_code: string | null } | null)?.referral_code ?? null)
      setReferrals((refRes.data ?? []) as UserReferral[])
      setCommissions((commRes.data ?? []) as UserReferralCommission[])
      setPayouts((payoutRes.data ?? []) as UserReferralPayout[])
      setLoading(false)
    }

    void fetchData()
  }, [userId])

  const referralLink = referralCode ? `${BASE_URL}/why-agrimanagerx?invite=${referralCode}` : null
  const waText = referralLink
    ? encodeURIComponent(
        `Hi! I came across an app that helps farmers track flocks and finances — even without internet. It's called AgriManagerX. You can try it free: ${referralLink}`
      )
    : ''

  const copyLink = () => {
    if (!referralLink) return
    navigator.clipboard.writeText(referralLink).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const totals = {
    pending: commissions.filter(c => c.status === 'pending').reduce((s, c) => s + c.amount, 0),
    approved: commissions.filter(c => c.status === 'approved').reduce((s, c) => s + c.amount, 0),
    paid: commissions.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0),
  }
  const pendingIds = commissions.filter(c => c.status === 'pending').map(c => c.id)
  const canRequest = totals.pending >= MIN_PAYOUT && pendingIds.length > 0

  const now = new Date()
  const periodStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const requestPayout = async () => {
    if (!userId || !canRequest) return
    setRequesting(true)
    setPayoutMsg(null)
    const { error } = await supabase.from('user_referral_payouts').insert({
      referrer_user_id: userId,
      period: periodStr,
      total_amount: totals.pending,
      commission_ids: pendingIds,
      status: 'requested',
    })
    if (error) {
      setPayoutMsg(`Error: ${error.message}`)
    } else {
      setPayoutMsg("Payout requested! We'll process it by the 15th.")
      setPayouts(p => [
        { id: 'pending-local', referrer_user_id: userId, period: periodStr, total_amount: totals.pending,
          commission_ids: pendingIds, status: 'requested', payment_reference: null,
          requested_at: new Date().toISOString(), paid_at: null },
        ...p,
      ])
    }
    setRequesting(false)
  }

  const convertedCount = referrals.filter(r => r.status === 'converted').length

  return (
    <div className="h-dvh flex flex-col bg-gray-50">
      <div className="bg-primary-600 px-4 pt-3 pb-4 safe-top">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 flex items-center justify-center text-white/80">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-white font-semibold text-lg flex-1">My Referrals</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Referral link card */}
        <div className="bg-primary-700 text-white rounded-2xl p-5">
          <p className="text-xs text-primary-300 font-semibold uppercase tracking-wide mb-1">Your Referral Link</p>
          {referralLink ? (
            <>
              <p className="font-mono text-sm bg-primary-800 rounded-lg px-3 py-2 mb-3 truncate">{referralLink}</p>
              <div className="flex gap-2">
                <button
                  onClick={copyLink}
                  className="flex items-center gap-1.5 bg-white text-primary-700 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-primary-50 transition-colors flex-1 justify-center"
                >
                  {copied ? <CheckCircle size={15} /> : <Copy size={15} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <a
                  href={`https://wa.me/?text=${waText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-[#25D366] text-white font-semibold text-sm px-4 py-2 rounded-lg hover:opacity-90 transition-opacity flex-1 justify-center"
                >
                  <Share2 size={15} />
                  WhatsApp
                </a>
              </div>
              <p className="text-xs text-primary-300 mt-3">
                Earn 20% commission whenever a farmer you invite upgrades to Pro.
              </p>
            </>
          ) : (
            <p className="text-sm text-primary-200">Loading your link…</p>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Referred', value: loading ? '—' : referrals.length, icon: <Users size={16} />, color: 'text-blue-600' },
            { label: 'Converted', value: loading ? '—' : convertedCount, icon: <TrendingUp size={16} />, color: 'text-green-600' },
            { label: 'Pending', value: loading ? '—' : `$${totals.pending.toFixed(2)}`, icon: <DollarSign size={16} />, color: 'text-amber-600' },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
              <div className={`${s.color} mb-1`}>{s.icon}</div>
              <p className="text-lg font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Payout request */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="font-semibold text-gray-900 text-sm">Request Payout</p>
              <p className="text-xs text-gray-500">
                {canRequest
                  ? `$${totals.pending.toFixed(2)} available — minimum $${MIN_PAYOUT}`
                  : `Minimum $${MIN_PAYOUT} required (you have $${totals.pending.toFixed(2)})`}
              </p>
            </div>
            <button
              onClick={() => void requestPayout()}
              disabled={!canRequest || requesting}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                canRequest && !requesting
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              {requesting ? <Loader2 size={14} className="animate-spin" /> : <DollarSign size={14} />}
              Request Payout
            </button>
          </div>
          {payoutMsg && (
            <p className={`mt-3 text-xs ${payoutMsg.startsWith('Error') ? 'text-red-600' : 'text-green-700'}`}>
              {payoutMsg}
            </p>
          )}
        </div>

        {/* Referrals list */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm">Your Referrals</h2>
          </div>
          {loading ? (
            <div className="py-10 text-center">
              <div className="w-5 h-5 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin mx-auto" />
            </div>
          ) : referrals.length === 0 ? (
            <div className="py-10 text-center">
              <Users size={32} className="text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No referrals yet. Share your link to get started!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {referrals.map(r => (
                <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{r.referred_email ?? 'Anonymous signup'}</p>
                    <p className="text-xs text-gray-400">{formatDate(r.created_at)}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 capitalize ${STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payout history */}
        {payouts.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 text-sm">Payout History</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {payouts.map(p => (
                <div key={p.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{p.period}</p>
                    <p className="text-xs text-gray-400">
                      {formatDate(p.requested_at)}
                      {p.payment_reference && ` · ${p.payment_reference}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">${p.total_amount.toFixed(2)}</p>
                    <span className={`text-xs font-medium capitalize ${p.status === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

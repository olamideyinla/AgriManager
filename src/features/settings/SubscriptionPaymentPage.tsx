import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, CheckCircle, Loader2, Shield } from 'lucide-react'
import { useSubscriptionStore } from '@/stores/subscription-store'
import { getCurrencyConfig, getCurrencyConfigByCode, formatPrice, CURRENCY_MAP, getCountryFromPhone, FIRST_YEAR_DISCOUNT } from '@/core/config/currencies'
import { TIERS } from '@/core/config/tiers'
import { useAuthStore } from '@/stores/auth-store'
import { supabase } from '@/core/config/supabase'
import { env } from '@/core/config/env'
import { db } from '@/core/database/db'
import { newRequestId } from '@/shared/utils/request-id'

// ── Paystack v2 inline types ──────────────────────────────────────────────────

declare global {
  interface Window {
    PaystackPop: new () => {
      newTransaction: (config: PaystackV2Config) => void
    }
  }
}

interface PaystackV2Config {
  key: string
  email: string
  amount: number          // smallest currency unit (kobo / pesewa / cent)
  currency?: string
  ref?: string
  metadata?: Record<string, unknown>
  onSuccess: (transaction: { reference: string }) => void
  onCancel: () => void
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function loadPaystackScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.PaystackPop) { resolve(); return }
    const existing = document.querySelector('script[src*="js.paystack.co"]')
    if (existing) {
      // Script tag exists — wait for it if still loading
      if (window.PaystackPop) { resolve(); return }
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('Paystack script failed to load')))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v2/inline.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load payment system'))
    document.head.appendChild(script)
  })
}

function generateRef(orgId: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  const suffix = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').slice(0, 5)
  return `amx-${orgId.slice(0, 8)}-${Date.now()}-${suffix}`
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function SubscriptionPaymentPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const plan       = (searchParams.get('plan') ?? 'pro') as 'pro' | 'x'
  const period     = (searchParams.get('period') ?? 'monthly') as 'monthly' | 'annual'
  const noDiscount = searchParams.get('nodiscount') === '1'

  const { appUser } = useAuthStore()
  const { setSubscription } = useSubscriptionStore()
  const tierConfig = TIERS[plan]

  // Read org currency from Dexie so local pricing shows even before a Supabase
  // subscription row exists (e.g. Nigerian users see ₦ not $).
  const org = useLiveQuery(
    () => appUser ? db.organizations.get(appUser.organizationId) : undefined,
    [appUser?.organizationId]
  )
  // Priority: 1) org.country (new accounts), 2) org.currency if non-USD (old accounts),
  // 3) phone-prefix inference (legacy fallback), 4) USD default.
  const localCurrency = (() => {
    if (org?.country) return getCurrencyConfig(org.country)
    if (org?.currency && org.currency !== 'USD') return getCurrencyConfigByCode(org.currency)
    const country = getCountryFromPhone(appUser?.phone)
    return (country ? CURRENCY_MAP[country] : null) ?? CURRENCY_MAP['DEFAULT']!
  })()
  const isNigeria = localCurrency.code === 'NGN'
  // What Paystack actually processes the charge in. Confirmed live that this
  // merchant account reliably processes NGN only — USD and several of the
  // "supported" currency codes we used to pass through directly (GHS/KES/
  // ZAR/etc) surfaced "currency not supported" from Paystack in practice.
  // Rather than guess which other codes this specific account accepts,
  // always charge in NGN — Nigeria's own existing price table — and show
  // that amount alongside the local/USD price so nothing is hidden.
  // Deliberately NOT what's shown as the primary price (see displayCurrency
  // below) — farmers should still see their own local currency/price, the
  // number they actually budgeted for.
  const chargeCurrency = CURRENCY_MAP['NG']!
  const displayCurrency = localCurrency

  const chargePriceNum =
    plan === 'x'
      ? chargeCurrency.x.annual
      : period === 'annual'
        ? chargeCurrency.pro.annual
        : chargeCurrency.pro.monthly
  const displayFullPriceNum =
    plan === 'x'
      ? displayCurrency.x.annual
      : period === 'annual'
        ? displayCurrency.pro.annual
        : displayCurrency.pro.monthly

  // Discount: 50% for first-year launch, unless upgrade is past the 6-month window
  const discountMultiplier = noDiscount ? 1 : FIRST_YEAR_DISCOUNT
  const priceNum    = chargePriceNum * discountMultiplier // basis for the actual Paystack amount
  const price       = formatPrice(displayFullPriceNum * discountMultiplier, displayCurrency)
  const fullPrice   = formatPrice(displayFullPriceNum, displayCurrency)
  const chargeAmount = formatPrice(priceNum, chargeCurrency) // what Paystack will actually charge, shown alongside the price above
  const periodLabel = plan === 'x' ? 'per year' : period === 'annual' ? 'per year' : 'per month'
  const isAnnual    = plan === 'x' || period === 'annual'

  const [scriptReady, setScriptReady] = useState(false)
  const [paying, setPaying]           = useState(false)
  const [paid, setPaid]               = useState(false)
  const [error, setError]             = useState<string | null>(null)

  useEffect(() => {
    loadPaystackScript()
      .then(() => setScriptReady(true))
      .catch(() => setError('Could not load payment system. Check your internet connection and try again.'))
  }, [])

  const paystackKey = (import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined) ?? ''

  const handlePay = () => {
    if (!scriptReady || !window.PaystackPop) return
    if (!appUser) { setError('You must be signed in to upgrade.'); return }
    if (!paystackKey) {
      setError('Payment system is not configured. Please contact support.')
      return
    }

    // Derive email — Paystack requires one; fall back to phone-based address
    const email = appUser.email
      ?? `${(appUser.phone ?? 'user').replace(/\D/g, '')}@agrimanager.app`

    const amount = Math.round(priceNum * 100) // convert to kobo / pesewa / cent

    setPaying(true)
    setError(null)

    try {
      const popup = new window.PaystackPop()
      popup.newTransaction({
        key:      paystackKey,
        email,
        amount,
        currency: chargeCurrency.code,
        ref:      generateRef(appUser.organizationId),
        metadata: {
          organization_id: appUser.organizationId,
          plan,
          period: isAnnual ? 'annual' : 'monthly',
          discount: noDiscount ? 'none' : 'first_year_50pct',
          custom_fields: [
            { display_name: 'Plan',     variable_name: 'plan',     value: plan },
            { display_name: 'Period',   variable_name: 'period',   value: isAnnual ? 'annual' : 'monthly' },
            { display_name: 'Discount', variable_name: 'discount', value: '50% off 1st year' },
          ],
        },

        onCancel: () => {
          setPaying(false)
        },

        onSuccess: async (transaction) => {
          try {
            // The subscription row is no longer written here directly - a
            // server-side function re-verifies the payment with Paystack's
            // own API (using the secret key) before activating anything, so
            // a client can't just claim success without a real charge.
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('No active session')

            const requestId = newRequestId()
            const res = await fetch(`${env.supabaseUrl}/functions/v1/verify-subscription-payment`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.access_token}`,
                'X-Request-Id': requestId,
              },
              body: JSON.stringify({ reference: transaction.reference }),
            })
            const json = await res.json()
            if (!res.ok || !json.ok) {
              console.warn(`[subscription] verify-subscription-payment (${requestId}) failed:`, json.error)
              throw new Error(json.error ?? `Verification failed (${res.status})`)
            }

            setSubscription(json.tier, isAnnual ? 'annual' : 'monthly', json.expiresAt)
            setPaid(true)
          } catch (e: unknown) {
            setError(
              'Payment received but we could not activate your plan. ' +
              ((e instanceof Error) ? e.message + ' ' : '') +
              'Please contact support with reference: ' + transaction.reference,
            )
          } finally {
            setPaying(false)
          }
        },
      })
    } catch (e: unknown) {
      setPaying(false)
      setError(
        'Could not open payment window. ' +
        ((e instanceof Error) ? e.message : 'Please try again or contact support.'),
      )
    }
  }

  // ── Success state ─────────────────────────────────────────────────────────

  if (paid) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-6 text-center safe-top safe-bottom">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle size={40} className="text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">You're all set!</h1>
        <p className="text-gray-500 mb-8">
          {tierConfig.name} plan is now active. Enjoy your upgraded features.
        </p>
        <button
          onClick={() => navigate('/dashboard', { replace: true })}
          className="btn-primary w-full max-w-xs"
        >
          Go to Dashboard
        </button>
      </div>
    )
  }

  // ── Payment form ──────────────────────────────────────────────────────────

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Header */}
      <div className="bg-primary-600 px-4 pt-safe-top pb-5">
        <div className="flex items-center gap-3 mt-2">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white -ml-2"
          >
            <ArrowLeft size={22} />
          </button>
          <div>
            <h1 className="text-white text-xl font-bold leading-tight">Complete Upgrade</h1>
            <p className="text-white/70 text-sm">{tierConfig.name} plan · {tierConfig.tagline}</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-5">
        {/* Plan summary card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center">
          <p className="text-sm text-gray-500 mb-1">You selected</p>
          <p className="text-2xl font-bold text-gray-900">AgriManager {tierConfig.name}</p>
          {!noDiscount && (
            <div className="inline-flex items-center gap-1.5 bg-primary-50 border border-primary-200 text-primary-700 text-xs font-bold px-2.5 py-1 rounded-full mt-3 mb-2">
              50% off · 1st year
            </div>
          )}
          <p className="text-3xl font-bold text-primary-600">{price}</p>
          <p className="text-sm text-gray-400 mb-1">{periodLabel}</p>
          {!noDiscount ? (
            <p className="text-xs text-gray-400">
              <span className="line-through">{fullPrice}</span> regular price · renews at full rate from year 2
            </p>
          ) : (
            <p className="text-xs text-gray-400">Regular rate · launch discount period has expired</p>
          )}
          {!isNigeria && (
            <p className="text-xs text-amber-600 mt-2">
              Your card will be charged {chargeAmount} — Paystack processes payments in Naira (₦), equivalent to the price above
            </p>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Pay button */}
        <button
          onClick={handlePay}
          disabled={!scriptReady || paying}
          className="btn-primary w-full py-4 text-base flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {paying ? (
            <><Loader2 size={20} className="animate-spin" /> Processing…</>
          ) : !scriptReady ? (
            <><Loader2 size={20} className="animate-spin" /> Loading…</>
          ) : (
            `Pay ${price}`
          )}
        </button>

        {/* Trust signal */}
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
          <Shield size={12} />
          <span>Secured by Paystack · SSL encrypted</span>
        </div>

        <button
          onClick={() => navigate(-1)}
          className="w-full text-center py-3 text-sm text-gray-500 font-medium"
        >
          Go back
        </button>
      </div>
    </div>
  )
}

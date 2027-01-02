import { useState } from 'react'
import { Calculator } from 'lucide-react'
import { CURRENCY_MAP, FIRST_YEAR_DISCOUNT } from '../../core/config/currencies'

/**
 * Estimates partner earnings from the live pro-plan pricing config, never
 * hardcoded figures. Models the same first-year-discount mechanics real
 * checkout applies (see FIRST_YEAR_DISCOUNT): a farmer's first payment is
 * discounted, so the 20% initial commission is computed off that discounted
 * amount, while 10% renewals are computed off the full price that applies
 * from year 2 onward.
 */

const PRO = CURRENCY_MAP.DEFAULT.pro

function volumeBonusRate(convertedCount: number): number {
  if (convertedCount >= 50) return 0.15
  if (convertedCount >= 25) return 0.10
  if (convertedCount >= 10) return 0.05
  return 0
}

export function PartnerEarningsCalculator() {
  const [farmers, setFarmers]   = useState('20')
  const [convRate, setConvRate] = useState('30')
  const [plan, setPlan]         = useState<'monthly' | 'annual'>('annual')
  const [renewals, setRenewals] = useState('2')

  const farmersNum  = Math.max(0, parseInt(farmers, 10) || 0)
  const convRateNum = Math.min(100, Math.max(0, parseFloat(convRate) || 0))
  const renewalsNum = Math.max(0, parseInt(renewals, 10) || 0)

  const convertedCount  = Math.round(farmersNum * (convRateNum / 100))
  const fullPrice       = plan === 'annual' ? PRO.annual : PRO.monthly
  const firstYearPrice  = fullPrice * FIRST_YEAR_DISCOUNT

  const initialCommission = convertedCount * firstYearPrice * 0.20
  const renewalPerPeriod  = convertedCount * fullPrice * 0.10
  const renewalCommission = renewalPerPeriod * renewalsNum

  const bonusRate   = volumeBonusRate(convertedCount)
  const bonusAmount = initialCommission * bonusRate

  const total = initialCommission + renewalCommission + bonusAmount

  const fmt = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center gap-2 mb-5">
        <Calculator size={20} className="text-primary-600" />
        <h3 className="font-bold text-gray-900 text-lg">Earnings Calculator</h3>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <label className="block">
          <span className="text-xs font-medium text-gray-600 mb-1 block">Farmers you expect to refer</span>
          <input type="number" min="0" value={farmers} onChange={e => setFarmers(e.target.value)} className="input-base" />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-gray-600 mb-1 block">Expected conversion rate (%)</span>
          <input type="number" min="0" max="100" value={convRate} onChange={e => setConvRate(e.target.value)} className="input-base" />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-gray-600 mb-1 block">Subscription plan</span>
          <select value={plan} onChange={e => setPlan(e.target.value as 'monthly' | 'annual')} className="input-base bg-white">
            <option value="monthly">Pro Monthly</option>
            <option value="annual">Pro Annual</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-gray-600 mb-1 block">Renewal periods to project</span>
          <input type="number" min="0" value={renewals} onChange={e => setRenewals(e.target.value)} className="input-base" />
        </label>
      </div>

      <div className="bg-gray-50 rounded-xl p-4 space-y-2.5 text-sm">
        <p className="text-xs text-gray-400 mb-1">≈ {convertedCount} converted subscriber{convertedCount === 1 ? '' : 's'} from {farmersNum} referred farmer{farmersNum === 1 ? '' : 's'}</p>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Initial commissions (20%)</span>
          <span className="font-semibold text-gray-900">{fmt(initialCommission)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Renewal commissions (10% × {renewalsNum})</span>
          <span className="font-semibold text-gray-900">{fmt(renewalCommission)}</span>
        </div>
        {bonusRate > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Estimated volume bonus (+{(bonusRate * 100).toFixed(0)}%)</span>
            <span className="font-semibold text-amber-700">{fmt(bonusAmount)}</span>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-gray-200 pt-2.5 mt-2.5">
          <span className="font-bold text-gray-900">Total estimated earnings</span>
          <span className="font-bold text-primary-700 text-lg">{fmt(total)}</span>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-4 leading-relaxed">
        Estimate only, based on current standard USD pricing and the published 20%/10% commission rates — not a guarantee of earnings.
        Actual commissions depend on real subscription amounts, country pricing, referral behaviour, and programme terms.
      </p>
    </div>
  )
}

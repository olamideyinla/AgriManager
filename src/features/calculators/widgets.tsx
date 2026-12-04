import { useState, type ComponentType } from 'react'
import { num, fmt, NumberField, ResultCard, CalcGrid } from './calcUi'

/** Small helper: a string-keyed field map with a per-key setter. */
function useFields<T extends Record<string, string>>(initial: T) {
  const [f, setF] = useState<T>(initial)
  const set = (k: keyof T) => (v: string) => setF((s) => ({ ...s, [k]: v }))
  return [f, set] as const
}

const money = 'enter in your own currency'

// ── 1. Feed Conversion Ratio ───────────────────────────────────────────────
function FcrCalculator() {
  const [f, set] = useFields({ feed: '3200', weight: '2000', birds: '1000' })
  const feed = num(f.feed)
  const weight = num(f.weight)
  const birds = num(f.birds)
  const fcr = weight > 0 ? feed / weight : 0
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Total feed consumed" value={f.feed} onChange={set('feed')} suffix="kg" />
          <NumberField label="Total live weight produced" value={f.weight} onChange={set('weight')} suffix="kg" help="Weight of surviving animals, not weight gain if you start from day-old." />
          <NumberField label="Number of animals (optional)" value={f.birds} onChange={set('birds')} help="Used to show feed and weight per animal." />
        </>
      }
      results={
        <>
          <ResultCard label="Feed Conversion Ratio (FCR)" value={fmt(fcr, 2)} highlight help="kg of feed per kg of live weight. Lower is better." />
          <ResultCard label="Feed per animal" value={birds > 0 ? `${fmt(feed / birds, 1)} kg` : '—'} />
          <ResultCard label="Weight per animal" value={birds > 0 ? `${fmt(weight / birds, 2)} kg` : '—'} />
        </>
      }
    />
  )
}

// ── 2. Broiler Production ───────────────────────────────────────────────────
function BroilerProductionCalculator() {
  const [f, set] = useFields({
    chicks: '1000', mortality: '5', target: '2.0', fcr: '1.7',
    feedPrice: '0.6', docCost: '0.9', other: '0.5', sell: '3.0',
  })
  const chicks = num(f.chicks)
  const sold = chicks * (1 - num(f.mortality) / 100)
  const liveWeight = sold * num(f.target)
  const feedNeeded = liveWeight * num(f.fcr)
  const feedCost = feedNeeded * num(f.feedPrice)
  const docCost = chicks * num(f.docCost)
  const otherCost = chicks * num(f.other)
  const totalCost = feedCost + docCost + otherCost
  const revenue = liveWeight * num(f.sell)
  const profit = revenue - totalCost
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Day-old chicks placed" value={f.chicks} onChange={set('chicks')} />
          <NumberField label="Mortality" value={f.mortality} onChange={set('mortality')} suffix="%" />
          <NumberField label="Target live weight per bird" value={f.target} onChange={set('target')} suffix="kg" />
          <NumberField label="Feed conversion ratio (FCR)" value={f.fcr} onChange={set('fcr')} />
          <NumberField label="Feed price per kg" value={f.feedPrice} onChange={set('feedPrice')} help={money} />
          <NumberField label="Day-old chick cost (each)" value={f.docCost} onChange={set('docCost')} help={money} />
          <NumberField label="Other cost per chick (meds, labour, energy)" value={f.other} onChange={set('other')} help={money} />
          <NumberField label="Sell price per kg (live)" value={f.sell} onChange={set('sell')} help={money} />
        </>
      }
      results={
        <>
          <ResultCard label="Net profit" value={fmt(profit)} highlight tone={profit >= 0 ? 'positive' : 'negative'} help="Revenue minus total cost for the batch." />
          <ResultCard label="Birds sold" value={fmt(sold)} />
          <ResultCard label="Total live weight" value={`${fmt(liveWeight)} kg`} />
          <ResultCard label="Feed needed" value={`${fmt(feedNeeded)} kg`} />
          <ResultCard label="Total cost" value={fmt(totalCost)} />
          <ResultCard label="Revenue" value={fmt(revenue)} />
          <ResultCard label="Profit per bird sold" value={sold > 0 ? fmt(profit / sold, 2) : '—'} tone={profit >= 0 ? 'positive' : 'negative'} />
        </>
      }
    />
  )
}

// ── 3. Egg Production ───────────────────────────────────────────────────────
function EggProductionCalculator() {
  const [f, set] = useFields({ hens: '500', lay: '80', days: '30' })
  const hens = num(f.hens)
  const eggsPerDay = (hens * num(f.lay)) / 100
  const totalEggs = eggsPerDay * num(f.days)
  const crates = totalEggs / 30
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Number of laying hens" value={f.hens} onChange={set('hens')} />
          <NumberField label="Laying percentage (hen-day)" value={f.lay} onChange={set('lay')} suffix="%" help="Eggs per 100 hens per day. A flock at peak lay is often 85–95%." />
          <NumberField label="Period" value={f.days} onChange={set('days')} suffix="days" />
        </>
      }
      results={
        <>
          <ResultCard label="Total eggs" value={fmt(totalEggs)} highlight help="Over the period entered." />
          <ResultCard label="Eggs per day" value={fmt(eggsPerDay)} />
          <ResultCard label="Crates (30 eggs)" value={fmt(crates, 1)} help="1 crate = 30 eggs." />
        </>
      }
    />
  )
}

// ── 4. Cost per Crate of Eggs ───────────────────────────────────────────────
function CostPerCrateCalculator() {
  const [f, set] = useFields({ eggs: '15000', feed: '9000', labour: '1500', other: '1000', sell: '' })
  const eggs = num(f.eggs)
  const totalCost = num(f.feed) + num(f.labour) + num(f.other)
  const crates = eggs / 30
  const costPerEgg = eggs > 0 ? totalCost / eggs : 0
  const costPerCrate = crates > 0 ? totalCost / crates : 0
  const sell = num(f.sell)
  const profitPerCrate = sell > 0 ? sell - costPerCrate : 0
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Eggs produced in the period" value={f.eggs} onChange={set('eggs')} />
          <NumberField label="Feed cost" value={f.feed} onChange={set('feed')} help={money} />
          <NumberField label="Labour cost" value={f.labour} onChange={set('labour')} help={money} />
          <NumberField label="Other cost (meds, energy, packaging)" value={f.other} onChange={set('other')} help={money} />
          <NumberField label="Selling price per crate (optional)" value={f.sell} onChange={set('sell')} help={money} />
        </>
      }
      results={
        <>
          <ResultCard label="Cost per crate" value={fmt(costPerCrate, 2)} highlight help="1 crate = 30 eggs." />
          <ResultCard label="Cost per egg" value={fmt(costPerEgg, 2)} />
          <ResultCard label="Crates produced" value={fmt(crates, 1)} />
          {sell > 0 && (
            <ResultCard label="Profit per crate" value={fmt(profitPerCrate, 2)} tone={profitPerCrate >= 0 ? 'positive' : 'negative'} />
          )}
        </>
      }
    />
  )
}

// ── 5. Poultry Farm Profitability ───────────────────────────────────────────
function PoultryProfitabilityCalculator() {
  const [f, set] = useFields({ revenue: '3000000', feed: '1600000', stock: '600000', labour: '300000', health: '120000', other: '150000' })
  const revenue = num(f.revenue)
  const totalCost = num(f.feed) + num(f.stock) + num(f.labour) + num(f.health) + num(f.other)
  const profit = revenue - totalCost
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0
  const roi = totalCost > 0 ? (profit / totalCost) * 100 : 0
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Total revenue (eggs + bird sales)" value={f.revenue} onChange={set('revenue')} help={money} />
          <NumberField label="Feed cost" value={f.feed} onChange={set('feed')} help={money} />
          <NumberField label="Stock cost (chicks / point-of-lay)" value={f.stock} onChange={set('stock')} help={money} />
          <NumberField label="Labour cost" value={f.labour} onChange={set('labour')} help={money} />
          <NumberField label="Health & medication cost" value={f.health} onChange={set('health')} help={money} />
          <NumberField label="Other cost (energy, transport, misc)" value={f.other} onChange={set('other')} help={money} />
        </>
      }
      results={
        <>
          <ResultCard label="Net profit" value={fmt(profit)} highlight tone={profit >= 0 ? 'positive' : 'negative'} />
          <ResultCard label="Total cost" value={fmt(totalCost)} />
          <ResultCard label="Profit margin" value={`${fmt(margin, 1)}%`} tone={margin >= 0 ? 'positive' : 'negative'} help="Net profit ÷ revenue." />
          <ResultCard label="Return on cost (ROI)" value={`${fmt(roi, 1)}%`} tone={roi >= 0 ? 'positive' : 'negative'} help="Net profit ÷ total cost." />
        </>
      }
    />
  )
}

// ── 6. Fish Farming Profitability ───────────────────────────────────────────
function FishProfitabilityCalculator() {
  const [f, set] = useFields({
    fingerlings: '2000', survival: '85', harvest: '0.8', fcr: '1.6',
    feedPrice: '0.8', fingerlingCost: '0.2', other: '200000', sell: '3.5',
  })
  const fingerlings = num(f.fingerlings)
  const fish = fingerlings * (num(f.survival) / 100)
  const totalWeight = fish * num(f.harvest)
  const feedNeeded = totalWeight * num(f.fcr)
  const feedCost = feedNeeded * num(f.feedPrice)
  const fingerlingCost = fingerlings * num(f.fingerlingCost)
  const totalCost = feedCost + fingerlingCost + num(f.other)
  const revenue = totalWeight * num(f.sell)
  const profit = revenue - totalCost
  const costPerKg = totalWeight > 0 ? totalCost / totalWeight : 0
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Fingerlings stocked" value={f.fingerlings} onChange={set('fingerlings')} />
          <NumberField label="Survival rate" value={f.survival} onChange={set('survival')} suffix="%" />
          <NumberField label="Harvest weight per fish" value={f.harvest} onChange={set('harvest')} suffix="kg" />
          <NumberField label="Feed conversion ratio (FCR)" value={f.fcr} onChange={set('fcr')} />
          <NumberField label="Feed price per kg" value={f.feedPrice} onChange={set('feedPrice')} help={money} />
          <NumberField label="Fingerling cost (each)" value={f.fingerlingCost} onChange={set('fingerlingCost')} help={money} />
          <NumberField label="Other cost total (labour, water, meds)" value={f.other} onChange={set('other')} help={money} />
          <NumberField label="Sell price per kg" value={f.sell} onChange={set('sell')} help={money} />
        </>
      }
      results={
        <>
          <ResultCard label="Net profit" value={fmt(profit)} highlight tone={profit >= 0 ? 'positive' : 'negative'} />
          <ResultCard label="Fish harvested" value={fmt(fish)} />
          <ResultCard label="Total weight" value={`${fmt(totalWeight)} kg`} />
          <ResultCard label="Feed needed" value={`${fmt(feedNeeded)} kg`} />
          <ResultCard label="Total cost" value={fmt(totalCost)} />
          <ResultCard label="Cost per kg" value={fmt(costPerKg, 2)} />
        </>
      }
    />
  )
}

// ── 7. Livestock Mortality Rate ─────────────────────────────────────────────
function MortalityCalculator() {
  const [f, set] = useFields({ opening: '1000', deaths: '40', culls: '10' })
  const opening = num(f.opening)
  const deaths = num(f.deaths)
  const culls = num(f.culls)
  const mortalityRate = opening > 0 ? (deaths / opening) * 100 : 0
  const survivors = opening - deaths - culls
  const survivalRate = opening > 0 ? ((opening - deaths) / opening) * 100 : 0
  return (
    <CalcGrid
      inputs={
        <>
          <NumberField label="Opening stock (animals placed)" value={f.opening} onChange={set('opening')} />
          <NumberField label="Deaths in the period" value={f.deaths} onChange={set('deaths')} />
          <NumberField label="Culls / removals (optional)" value={f.culls} onChange={set('culls')} help="Animals removed but not dead; excluded from the mortality rate." />
        </>
      }
      results={
        <>
          <ResultCard label="Mortality rate" value={`${fmt(mortalityRate, 2)}%`} highlight tone={mortalityRate > 0 ? 'negative' : 'neutral'} help="Deaths ÷ opening stock." />
          <ResultCard label="Survival rate" value={`${fmt(survivalRate, 2)}%`} tone="positive" />
          <ResultCard label="Animals remaining" value={fmt(survivors)} help="Opening minus deaths and culls." />
        </>
      }
    />
  )
}

// ── 8. Farm Operating Cost ──────────────────────────────────────────────────
function OperatingCostCalculator() {
  const [f, set] = useFields({
    feed: '1600000', labour: '300000', health: '120000', energy: '180000',
    water: '40000', transport: '90000', maintenance: '70000', other: '100000', units: '',
  })
  const rows: { label: string; key: keyof typeof f }[] = [
    { label: 'Feed', key: 'feed' },
    { label: 'Labour', key: 'labour' },
    { label: 'Health & meds', key: 'health' },
    { label: 'Energy / power', key: 'energy' },
    { label: 'Water', key: 'water' },
    { label: 'Transport', key: 'transport' },
    { label: 'Maintenance', key: 'maintenance' },
    { label: 'Other', key: 'other' },
  ]
  const total = rows.reduce((s, r) => s + num(f[r.key]), 0)
  const units = num(f.units)
  const costPerUnit = units > 0 ? total / units : 0
  return (
    <CalcGrid
      inputs={
        <>
          {rows.map((r) => (
            <NumberField key={r.key} label={r.label} value={f[r.key]} onChange={set(r.key)} help={money} />
          ))}
          <NumberField label="Output units (optional)" value={f.units} onChange={set('units')} help="e.g. birds, kg, crates — to get cost per unit." />
        </>
      }
      results={
        <>
          <ResultCard label="Total operating cost" value={fmt(total)} highlight />
          {units > 0 && <ResultCard label="Cost per unit" value={fmt(costPerUnit, 2)} />}
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">Cost structure</p>
            <ul className="space-y-2">
              {rows.map((r) => {
                const v = num(f[r.key])
                const pct = total > 0 ? (v / total) * 100 : 0
                return (
                  <li key={r.key} className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{r.label}</span>
                    <span className="font-medium text-gray-900">{fmt(pct, 1)}%</span>
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      }
    />
  )
}

/** slug → calculator widget. Keys match CALCULATORS in config.ts. */
export const CALC_WIDGETS: Record<string, ComponentType> = {
  'feed-conversion-ratio-calculator': FcrCalculator,
  'broiler-production-calculator': BroilerProductionCalculator,
  'egg-production-calculator': EggProductionCalculator,
  'cost-per-crate-of-eggs-calculator': CostPerCrateCalculator,
  'poultry-farm-profitability-calculator': PoultryProfitabilityCalculator,
  'fish-farming-profitability-calculator': FishProfitabilityCalculator,
  'livestock-mortality-rate-calculator': MortalityCalculator,
  'farm-operating-cost-calculator': OperatingCostCalculator,
}

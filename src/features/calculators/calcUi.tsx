import type { ReactNode } from 'react'

/** Parse a form string to a finite number, defaulting to 0. */
export function num(s: string | number): number {
  const n = typeof s === 'number' ? s : parseFloat(s)
  return Number.isFinite(n) ? n : 0
}

/** Locale-formatted number; returns an em dash for non-finite input. */
export function fmt(n: number, decimals = 0): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** A labelled numeric input used across all calculators. */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  help,
  step = 'any',
  min = 0,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  suffix?: string
  help?: string
  step?: string
  min?: number
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition"
        />
        {suffix && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
      {help && <span className="block text-xs text-gray-500 mt-1">{help}</span>}
    </label>
  )
}

/** A single computed result tile. `highlight` makes it the headline figure. */
export function ResultCard({
  label,
  value,
  help,
  highlight = false,
  tone = 'neutral',
}: {
  label: string
  value: ReactNode
  help?: string
  highlight?: boolean
  tone?: 'neutral' | 'positive' | 'negative'
}) {
  const toneClass =
    tone === 'positive' ? 'text-emerald-600' : tone === 'negative' ? 'text-red-600' : 'text-gray-900'
  return (
    <div
      className={
        highlight
          ? 'rounded-2xl border-2 border-primary-500 bg-primary-50/50 p-5'
          : 'rounded-2xl border border-gray-200 bg-white p-5'
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${toneClass}`}>{value}</p>
      {help && <p className="text-xs text-gray-500 mt-1">{help}</p>}
    </div>
  )
}

/** Wraps a calculator: inputs on the left, results on the right (stacked on mobile). */
export function CalcGrid({ inputs, results }: { inputs: ReactNode; results: ReactNode }) {
  return (
    <div className="grid lg:grid-cols-2 gap-8">
      <div className="space-y-4">{inputs}</div>
      <div className="space-y-4">{results}</div>
    </div>
  )
}

import type { CSSProperties } from 'react'

// The exact homepage hero-sky gradient, so auth pages share the marketing look.
export const HERO_SKY: CSSProperties = {
  background: [
    'radial-gradient(38% 46% at 50% 26%, #fff 30%, #0000)',
    'radial-gradient(30% 44% at 4% 92%, #3f8f689e, #0000)',
    'radial-gradient(30% 48% at 97% 84%, #3f8f6894, #0000)',
    'radial-gradient(42% 50% at 8% 30%, #cfe9f8, #0000)',
    'radial-gradient(42% 50% at 94% 26%, #d3ebf7, #0000)',
    'linear-gradient(#f6fbfd, #dff1e7)',
  ].join(','),
}

// Shared input styling (mirrors the homepage contact form).
export const authInput =
  'w-full rounded-xl border border-ag-border bg-white px-4 py-3 text-ag-ink outline-none transition-colors placeholder:text-ag-body/50 focus:border-ag-400 focus:ring-2 focus:ring-ag-400/40'

// Standard primary / secondary auth buttons (rounded-full, ag-600).
export const authPrimaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-ag-600 px-6 text-base font-semibold text-white transition-colors hover:bg-ag-700 disabled:cursor-not-allowed disabled:opacity-60'
export const authSecondaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-ag-200 bg-white px-6 text-base font-semibold text-ag-ink transition-colors hover:bg-ag-subtle'

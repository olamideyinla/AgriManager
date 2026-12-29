import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { HERO_SKY } from './auth-styles'

export function AuthLogo() {
  return (
    <a href="/" className="mb-6 inline-flex items-center gap-2 self-center" aria-label="AgriManagerX home">
      <span className="grid size-9 place-items-center rounded-xl bg-ag-600 text-lg shadow-sm" aria-hidden>🌾</span>
      <span className="text-lg font-bold tracking-tight text-ag-ink">AgriManagerX</span>
    </a>
  )
}

export function AuthShell({
  title, subtitle, onBack, children, footer, wide = false,
}: {
  title: string
  subtitle?: string
  onBack?: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  return (
    <div className="min-h-dvh overflow-y-auto safe-top safe-bottom" style={HERO_SKY}>
      <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
        <div className={`flex w-full flex-col ${wide ? 'max-w-lg' : 'max-w-md'}`}>
          <AuthLogo />
          <div className="rounded-3xl border border-ag-border bg-white/90 p-6 shadow-xl shadow-ag-900/5 backdrop-blur sm:p-8">
            <div className="flex items-start gap-2">
              {onBack && (
                <button
                  onClick={onBack}
                  aria-label="Back"
                  className="-ml-2 grid size-9 shrink-0 place-items-center rounded-lg text-ag-body transition-colors hover:bg-ag-subtle"
                >
                  <ChevronLeft size={22} />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold tracking-tight text-ag-ink">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-ag-body">{subtitle}</p>}
              </div>
            </div>
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-6 text-center text-sm text-ag-body">{footer}</div>}
        </div>
      </div>
    </div>
  )
}

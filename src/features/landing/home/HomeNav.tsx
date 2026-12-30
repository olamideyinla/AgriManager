import { useEffect, useState } from 'react'
import { ChevronDown, Menu, X, ArrowRight } from 'lucide-react'

const NAV = [
  { label: 'Features', href: '/features' },
  { label: 'How it Works', href: '/how-it-works' },
  { label: 'Solutions', href: '/features', dropdown: true },
  { label: 'Calculators', href: '/farm-calculators' },
  { label: 'Guides', href: '/blog' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Partners', href: '/partners' },
]

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <a href="/" className={`inline-flex items-center gap-1.5 ${className}`} aria-label="AgriManagerX home">
      <span aria-hidden className="text-2xl leading-none">🌾</span>
      <span className="text-xl font-bold tracking-tight">AgriManagerX</span>
    </a>
  )
}

export default function HomeNav() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 md:px-6 md:pt-4">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full border border-ag-border/80 bg-white/90 pl-5 pr-3 shadow-sm backdrop-blur md:h-16 md:pl-6 md:pr-4">
        <Wordmark className="text-ag-700" />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-[0.9375rem] font-medium text-ag-ink/80 transition-colors hover:text-ag-link"
            >
              {item.label}
              {item.dropdown && <ChevronDown size={16} className="text-ag-ink/50" />}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <a href="/auth/welcome" className="inline-flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-medium text-ag-ink/80 transition-colors hover:text-ag-link">
            Sign In
          </a>
          <a href="/auth/signup" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ag-600 px-5 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-ag-700">
            Get Started
          </a>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="grid size-11 place-items-center rounded-full text-ag-ink transition-colors hover:bg-ag-subtle lg:hidden"
        >
          <Menu size={22} />
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-ag-900 text-white lg:hidden">
          <div className="flex h-14 shrink-0 items-center justify-between px-5 md:h-16">
            <Wordmark className="text-white" />
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/10"
            >
              <X size={22} />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-2">
            {NAV.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-white/10 py-4 text-3xl font-bold text-white/90"
              >
                {item.label}
                {item.dropdown && <ArrowRight size={22} className="text-white/60" />}
              </a>
            ))}
          </nav>
          <div className="space-y-3 px-5 pb-8 pt-4">
            <a href="/auth/signup" onClick={() => setOpen(false)} className="block rounded-full bg-white py-3.5 text-center text-base font-semibold text-ag-900">
              Get Started
            </a>
            <a href="/auth/welcome" onClick={() => setOpen(false)} className="block rounded-full border border-white/30 py-3.5 text-center text-base font-semibold text-white">
              Sign In
            </a>
          </div>
        </div>
      )}
    </header>
  )
}

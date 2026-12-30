import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Scroll-reveal wrapper (fade + slide up, one-way) — the reference design
 * (agrimanagerx-pi.vercel.app) reveals every below-the-fold section the same
 * way via a `data-reveal` attribute; this project already had the matching
 * `.ag-reveal` / `.is-in` CSS in home.css, just nothing ever toggled it.
 */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [isIn, setIsIn] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`ag-reveal ${isIn ? 'is-in' : ''} ${className}`}>
      {children}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'

function parseNumeric(raw: string): { prefix: string; number: number; suffix: string; decimals: number } | null {
  const m = raw.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/)
  if (!m) return null
  const [, prefix, numStr, suffix] = m
  const clean = numStr.replace(/,/g, '')
  const decimals = clean.includes('.') ? clean.split('.')[1].length : 0
  return { prefix, number: parseFloat(clean), suffix, decimals }
}

function formatWithCommas(n: number, decimals: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

/**
 * Counts up to the numeric part of `value` (e.g. "$1,500", "100K+", "98%")
 * the first time it scrolls into view, and re-animates between old/new value
 * on later prop changes (e.g. the Pricing monthly/yearly toggle) without
 * needing to scroll again. Non-numeric values (e.g. "Free") render as-is.
 */
export function AnimatedNumber({ value, duration = 1200 }: { value: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const revealedRef = useRef(false)
  const prevNumberRef = useRef<number | null>(null)
  const parsed = parseNumeric(value)
  const [display, setDisplay] = useState(
    parsed ? `${parsed.prefix}${formatWithCommas(0, parsed.decimals)}${parsed.suffix}` : value,
  )

  useEffect(() => {
    if (!parsed) { setDisplay(value); return }
    let raf = 0
    let cancelled = false

    const runAnimation = (from: number, to: number) => {
      const start = performance.now()
      const tick = (now: number) => {
        if (cancelled) return
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        const current = from + (to - from) * eased
        setDisplay(`${parsed.prefix}${formatWithCommas(current, parsed.decimals)}${parsed.suffix}`)
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    if (!revealedRef.current) {
      const el = ref.current
      if (!el) return
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            revealedRef.current = true
            prevNumberRef.current = parsed.number
            runAnimation(0, parsed.number)
            observer.disconnect()
          }
        },
        { threshold: 0.3 },
      )
      observer.observe(el)
      return () => { cancelled = true; cancelAnimationFrame(raf); observer.disconnect() }
    }

    if (prevNumberRef.current !== parsed.number) {
      runAnimation(prevNumberRef.current ?? 0, parsed.number)
      prevNumberRef.current = parsed.number
    }
    return () => { cancelled = true; cancelAnimationFrame(raf) }
  }, [parsed?.number, value, duration])

  return <span ref={ref}>{display}</span>
}

import { useEffect, useRef } from 'react'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
// The redesigned marketing homepage, rendered from the design's own markup +
// compiled CSS (see public/newhome/). The old 🌾 wordmark is swapped in and all
// CTAs point at our real routes (/auth/*, /features, /pricing, …).
import homeHtml from './newhome.html?raw'

export default function NewHomePage() {
  const ref = useRef<HTMLDivElement>(null)
  usePageTitle('Free Farm Management Software for Poultry & Crops | AgriManagerX')

  useEffect(() => {
    // Load the design's own compiled stylesheet, scoped to this page.
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = '/newhome/home.css'
    link.dataset.newhome = 'true'
    document.head.appendChild(link)

    const root = ref.current
    const cleanups: Array<() => void> = [() => link.remove()]
    if (!root) return () => cleanups.forEach((c) => c())

    const on = (el: Element | null, ev: string, fn: EventListener) => {
      if (!el) return
      el.addEventListener(ev, fn)
      cleanups.push(() => el.removeEventListener(ev, fn))
    }

    // Mobile menu (native <dialog>)
    const dialog = root.querySelector<HTMLDialogElement>('dialog.phone-menu')
    const openMenu = () => {
      try { dialog?.showModal() } catch { dialog?.setAttribute('open', '') }
    }
    const closeMenu = () => {
      try { dialog?.close() } catch { dialog?.removeAttribute('open') }
    }
    on(root.querySelector('button[aria-label="Open menu"]'), 'click', openMenu)
    on(root.querySelector('button[aria-label="Close menu"]'), 'click', closeMenu)
    dialog?.querySelectorAll('a').forEach((a) => on(a, 'click', closeMenu))

    // Collapsibles (nav dropdowns + footer accordions) driven by aria-controls.
    root.querySelectorAll('button[aria-controls]').forEach((btn) => {
      const id = btn.getAttribute('aria-controls')
      const target = id ? root.querySelector(`#${CSS.escape(id)}`) : null
      if (!target) return
      target.setAttribute('hidden', '') // start collapsed (matches aria-expanded="false")
      on(btn, 'click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true'
        btn.setAttribute('aria-expanded', String(!expanded))
        if (expanded) target.setAttribute('hidden', '')
        else target.removeAttribute('hidden')
      })
    })

    return () => cleanups.forEach((c) => c())
  }, [])

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: homeHtml }} />
}

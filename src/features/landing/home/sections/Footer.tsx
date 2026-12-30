import { SUPPORT_EMAIL } from '../../config/contact'

const COLS = [
  { h: 'Product', links: [['Features', '/features'], ['How it Works', '/how-it-works'], ['Livestock Operations', '/features#livestock'], ['Crop & Field Management', '/features#crops'], ['Machinery & Assets', '/features#machinery'], ['Pricing', '/pricing']] },
  { h: 'Company', links: [['About Us', '/about'], ['Book a Demo', '/demo'], ['Partner Program', '/partners'], ['Apply to Partner', '/partners/apply']] },
  { h: 'Contact', links: [['Contact Us', '/contact'], ['Email Us', `mailto:${SUPPORT_EMAIL}`], ['WhatsApp Support', 'https://wa.me/2348035014742'], ['FAQ', '/faq']] },
  { h: 'Legal', links: [['Privacy Policy', '/privacy'], ['Terms of Service', '/terms']] },
]

export default function Footer() {
  return (
    <footer className="bg-black text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 md:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="max-w-xs">
            <a href="/" className="inline-flex items-center gap-1.5">
              <span aria-hidden className="text-2xl">🌾</span>
              <span className="text-xl font-bold tracking-tight">AgriManagerX</span>
            </a>
            <p className="mt-3 text-sm text-white/60">The operational OS for growing farms. Run your livestock, crops, inventory, and reports from one place, even offline.</p>
            <div className="mt-4 flex gap-2">
              <a href="https://twitter.com/agrimanagerx" aria-label="X (Twitter)" className="grid size-9 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
                <img src="/newhome/media/logo-x.svg" alt="" className="size-4 object-contain invert" />
              </a>
              <a href="https://wa.me/2348035014742" aria-label="WhatsApp" className="grid size-9 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
                <img src="/newhome/media/logo-whatsapp.svg" alt="" className="size-4 object-contain" />
              </a>
            </div>
          </div>
          {COLS.map((c) => (
            <div key={c.h}>
              <h3 className="text-sm font-semibold text-white">{c.h}</h3>
              <ul className="mt-3 space-y-2">
                {c.links.map(([l, h]) => (
                  <li key={l}><a href={h} className="text-sm text-white/60 transition-colors hover:text-white">{l}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-sm text-white/50 sm:flex-row">
          <p>© 2026 AgriManagerX · All rights reserved</p>
          <p>Made with ♥︎ for farmers everywhere</p>
        </div>
      </div>
    </footer>
  )
}

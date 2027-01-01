import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Gift } from 'lucide-react'
import { LandingLayout } from './components/LandingLayout'
import { useScrollReveal } from '../../shared/hooks/useScrollReveal'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { trackEvent } from '../../shared/utils/analytics'
import { FEATURE_MODULES } from './config/modules'

const REF_STORAGE_KEY = 'agri-user-ref-code'

export default function WhyAgriManagerXPage() {
  const navigate = useNavigate()
  const ref = useScrollReveal<HTMLDivElement>()
  const [searchParams] = useSearchParams()

  usePageMeta(
    'Why AgriManagerX',
    'See why farmers are switching from notebooks and spreadsheets to AgriManagerX — free to start, works offline, built for real farms.'
  )

  useEffect(() => {
    const invite = searchParams.get('invite')
    if (invite) localStorage.setItem(REF_STORAGE_KEY, invite.toUpperCase())
  }, [searchParams])

  return (
    <LandingLayout>
      {/* Hero */}
      <section className="pt-32 pb-14 bg-gradient-to-br from-earth-100 via-primary-50 to-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-tight mb-5">
            Your farm deserves better than a notebook.
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 font-body leading-relaxed mb-8">
            A friend told you about AgriManagerX for a reason. Here's what it actually does for a farm like yours —
            and why it's free to try today.
          </p>
          <button
            onClick={() => {
              trackEvent('CTA Click', { button: 'why-agrimanagerx-hero' })
              navigate('/auth/signup')
            }}
            className="bg-primary-600 text-white font-bold text-lg px-8 py-4 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg"
          >
            Start Free — No Card Needed
          </button>
        </div>
      </section>

      {/* The problem */}
      <section className="py-16 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-3xl text-gray-900 mb-4">You already know the pain.</h2>
          <p className="text-gray-600 leading-relaxed">
            Feed bought but nobody remembers how much. A sick animal caught too late. A season that "felt" profitable
            but you can't prove it to a bank. Paper records nobody can find when it matters.
          </p>
          <p className="text-gray-600 leading-relaxed mt-3">
            AgriManagerX exists to fix exactly that — one daily entry at a time.
          </p>
        </div>
      </section>

      {/* What you get */}
      <section className="py-16 bg-gray-50">
        <div ref={ref} className="reveal max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-2xl sm:text-3xl text-gray-900 text-center mb-10">What you get</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURE_MODULES.map(m => (
              <div key={m.slug} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="text-3xl mb-2">{m.emoji}</div>
                <h3 className="font-semibold text-gray-900 mb-1 font-body">{m.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{m.tagline}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-8">
            <a href="/features" className="text-primary-700 font-semibold hover:text-primary-800 transition-colors">
              See every feature in detail →
            </a>
          </div>
        </div>
      </section>

      {/* Why free matters */}
      <section className="py-16 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-3xl text-gray-900 mb-4">Try it with nothing to lose.</h2>
          <p className="text-gray-600 leading-relaxed mb-8">
            Start on the Free plan — real farm tracking, daily entry, dashboards, and offline mode, at no cost.
            Upgrade only if and when your farm grows into needing more.
          </p>
          <button
            onClick={() => {
              trackEvent('CTA Click', { button: 'why-agrimanagerx-free' })
              navigate('/auth/signup')
            }}
            className="bg-primary-600 text-white font-bold text-lg px-8 py-4 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg"
          >
            Start Free
          </button>
        </div>
      </section>

      {/* Static earn mention — the live referral link/stats live in the app at
          /settings/referrals (auth-store + Supabase are app-only dependencies,
          deliberately kept out of this page to keep the marketing bundle lean). */}
      <section className="py-16 bg-amber-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <Gift size={32} className="text-amber-600 mx-auto mb-4" />
          <h2 className="font-display text-2xl sm:text-3xl text-gray-900 mb-3">Know a farmer still running things from memory?</h2>
          <p className="text-gray-600">
            Send them this page. <span className="font-semibold text-amber-700">Earn 20% commission</span> when a farmer you invite upgrades to Pro.
          </p>
          <p className="text-sm text-gray-500 mt-4">
            Already using AgriManagerX?{' '}
            <a href="/settings/referrals" className="text-amber-700 font-semibold hover:underline">
              Get your referral link in Refer &amp; Earn →
            </a>
          </p>
        </div>
      </section>
    </LandingLayout>
  )
}

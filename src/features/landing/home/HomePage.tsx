import { usePageTitle } from '../../../shared/hooks/usePageTitle'
import HomeNav from './HomeNav'
import Hero from './Hero'
import { NumbersBand, Benefits, Problem, Features, EnterpriseTypes } from './sections/MidSections'
import { HowItWorks, Results, Testimonials, Pricing, FAQ, FinalCTA } from './sections/LowerSections'
import Contact from './sections/HomeContact'
import Footer from './sections/Footer'
import './home.css'

export default function HomePage() {
  usePageTitle('Free Farm Management Software for Poultry & Crops | AgriManagerX')
  return (
    <div className="min-h-dvh overflow-x-hidden bg-ag-bg font-sans text-ag-ink antialiased">
      <HomeNav />
      <main>
        <Hero />
        <NumbersBand />
        <Benefits />
        <Problem />
        <Features />
        <EnterpriseTypes />
        <HowItWorks />
        <Results />
        <Testimonials />
        <Pricing />
        <FAQ />
        <FinalCTA />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}

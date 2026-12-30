import { usePageTitle } from '../../../shared/hooks/usePageTitle'
import HomeNav from './HomeNav'
import Hero from './Hero'
import { Reveal } from './Reveal'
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
        <Reveal><NumbersBand /></Reveal>
        <Reveal><Benefits /></Reveal>
        <Reveal><Problem /></Reveal>
        <Reveal><Features /></Reveal>
        <Reveal><EnterpriseTypes /></Reveal>
        <Reveal><HowItWorks /></Reveal>
        <Reveal><Results /></Reveal>
        <Reveal><Testimonials /></Reveal>
        <Reveal><Pricing /></Reveal>
        <Reveal><FAQ /></Reveal>
        <Reveal><FinalCTA /></Reveal>
        <Reveal><Contact /></Reveal>
      </main>
      <Footer />
    </div>
  )
}

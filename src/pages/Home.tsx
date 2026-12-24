import { ContactSection } from '../components/home/ContactSection'
import { FeaturedWorkSection } from '../components/home/FeaturedWorkSection'
import { HeroSection } from '../components/home/HeroSection'
import { SkillsSection } from '../components/home/SkillsSection'
import { SummarySection } from '../components/home/SummarySection'
import { useHomeMotion } from '../components/home/useHomeMotion'
import './Home.css'

export function Home() {
  useHomeMotion()
  return (
    <>
      <HeroSection />
      <SummarySection />
      <SkillsSection />
      <FeaturedWorkSection />
      <ContactSection />
    </>
  )
}

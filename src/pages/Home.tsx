import { useMotionEnabled } from '../hooks/useMotionEnabled'
import { HeroSection } from '../components/home/HeroSection'
import { SummarySection } from '../components/home/SummarySection'
import { SkillsSection } from '../components/home/SkillsSection'
import { FeaturedWorkSection } from '../components/home/FeaturedWorkSection'
import { ContactSection } from '../components/home/ContactSection'
import './Home.css'

export function Home() {
  const motionEnabled = useMotionEnabled()

  return (
    <div className="home-page" data-motion={motionEnabled ? 'enabled' : 'disabled'}>
      <HeroSection />
      <SummarySection motionEnabled={motionEnabled} />
      <SkillsSection motionEnabled={motionEnabled} />
      <FeaturedWorkSection motionEnabled={motionEnabled} />
      <ContactSection motionEnabled={motionEnabled} />
    </div>
  )
}

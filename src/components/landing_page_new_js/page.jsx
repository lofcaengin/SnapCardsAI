import React from 'react'
import { Navbar } from "./navbar"
import { HeroSection } from "./hero-section"
import { FeaturesSection } from "./features-section"
import { WhySection } from "./why-section"
import { ReviewsSection } from "./reviews-section"
import { FAQSection } from "./faq-section"
import { CTASection } from "./cta-section"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <WhySection />
      <ReviewsSection />
      <FAQSection />
      <CTASection />
    </div>
  )
}

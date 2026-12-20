import React, { useState } from 'react'
import { Navbar } from "./navbar"
import { HeroSection } from "./hero-section"
import { HowItWorks } from "./how-it-works"
import { FeaturesSection } from "./features-section"
import { ReviewsSection } from "./reviews-section"
import { PricingSection } from "./pricing-section"
import { FAQSection } from "./faq-section"
import { CTASection } from "./cta-section"
import { AuthModal } from "./auth-modal"
import { useAuth } from '../../contexts/AuthContext'
import { useTransitionNavigate } from '../../lib/pageTransition'
import { DEMO_MODE } from '../../demo/demoMode'

export default function LandingPage() {
  // null when closed, otherwise 'login' or 'signup'.
  const [authMode, setAuthMode] = useState(null)
  const { currentUser, login } = useAuth()
  // The demo build skips the form: Log in and signup open the sample account,
  // and the / route then sends the visitor to their sets.
  const openLogin = DEMO_MODE ? () => login() : () => setAuthMode('login')
  const openSignup = DEMO_MODE ? () => login() : () => setAuthMode('signup')
  const navigate = useTransitionNavigate()
  const signedIn = Boolean(currentUser)
  // Signed-in visitors (they reach this page from the app header's logo) get
  // their sets instead of a signup form.
  const startAction = signedIn ? () => navigate('/dashboard') : openSignup

  return (
    <div className="landing-root min-h-screen bg-white font-text text-[#262931]">
      <Navbar onLogin={openLogin} onSignup={openSignup} />
      <main>
        <HeroSection onStart={startAction} signedIn={signedIn} />
        <HowItWorks />
        <FeaturesSection />
        <ReviewsSection />
        <PricingSection onStart={startAction} signedIn={signedIn} />
        <FAQSection />
        <CTASection onStart={startAction} signedIn={signedIn} />
      </main>
      {authMode && (
        <AuthModal mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthMode(null)} />
      )}
    </div>
  )
}

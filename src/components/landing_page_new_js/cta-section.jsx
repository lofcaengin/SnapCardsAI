import React from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

// SVG Icon Components
const Clock = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
)

const ArrowRight = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
)

export function CTASection() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  
  const handleCTAClick = () => {
    if (currentUser) {
      navigate('/dashboard')
    } else {
      // Find the signup/login button in the navbar and click it
      const navbarButtons = document.querySelectorAll('nav button')
      const signupButton = Array.from(navbarButtons).find(button => 
        button.textContent.includes('Signup/Login')
      )
      
      if (signupButton) {
        signupButton.click()
      }
    }
  }
  return (
    <section className="py-20 bg-gradient-to-br from-polynesian_blue-600 to-moonstone-600">
      <div className="container mx-auto px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-center mb-6">
            <Clock className="w-6 h-6 text-white mr-2" />
            <span className="text-white/90 font-medium">Quick Start</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Start Learning in 60 Seconds—No Setup Needed
          </h2>

          <p className="text-xl text-white/90 mb-8 leading-relaxed">
            Paste text, pick a topic, or try a sample set now.
          </p>

          <button 
            onClick={handleCTAClick}
            className="bg-orange_red-500 hover:bg-orange_red-600 text-white px-8 py-4 rounded-lg text-lg font-semibold inline-flex items-center shadow-xl"
          >
            {currentUser ? 'Go to Dashboard' : 'Try It Now'}
            <ArrowRight className="w-5 h-5 ml-2" />
          </button>

          <div className="mt-12 grid md:grid-cols-3 gap-6 text-white/90">
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-yellow_green-400 rounded-full"></div>
              <span>No credit card required</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-yellow_green-400 rounded-full"></div>
              <span>Free trial included</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-yellow_green-400 rounded-full"></div>
              <span>Cancel anytime</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

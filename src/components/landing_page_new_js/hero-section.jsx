import React from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

export function HeroSection() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  
  const handleHeroButtonClick = () => {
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
    <section className="bg-gradient-to-br from-polynesian_blue-50 to-moonstone-50 py-20">
      <div className="container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-tekhelet-500 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v3m0 12v3m-9-9H6m12 0h3m-2.5-6.5-2 2m-7 7-2 2m0-11 2 2m7 7 2 2" />
            </svg>
            <span className="text-tekhelet-600 font-medium">AI-Powered Learning</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-bold text-polynesian_blue-900 mb-6 leading-tight">
            Stop wasting time creating flashcards:
            <span className="text-moonstone-600"> smart flashcards built by AI</span>
          </h1>

          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
            Import texts, pick words, and let AI generate perfect flashcards with native sentences.
          </p>

          <button 
            onClick={handleHeroButtonClick}
            className="bg-orange_red-500 hover:bg-orange_red-600 text-white px-8 py-4 rounded-lg text-lg font-semibold inline-flex items-center"
          >
            {currentUser ? 'Go to Dashboard' : 'Start Learning Smarter'}
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 ml-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>

          <div className="mt-12 bg-white rounded-lg shadow-xl max-w-md mx-auto overflow-hidden text-left">
            <div className="p-8 relative">
              {/* Top section with flag and card count */}
              <div className="flex justify-between items-start mb-4">
                <span role="img" aria-label="German flag" className="text-2xl">🇩🇪</span>
                <div className="bg-gray-100 px-4 py-1 rounded-full text-gray-600 text-sm">
                  28 cards
                </div>
              </div>
              
              {/* Title and subtitle */}
              <h3 className="text-2xl font-bold text-blue-800 mt-4">Business German B2</h3>
              <p className="text-gray-600 mt-1">German</p>
              
              {/* Updated timestamp */}
              <p className="text-gray-500 text-sm mt-8">Updated Yesterday</p>
              
              {/* Progress section */}
              <div className="mt-8">
                <p className="text-gray-600 mb-2">Progress</p>
                <div className="flex items-center">
                  <div className="flex-grow h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-400 rounded-full" style={{ width: '13%' }}></div>
                  </div>
                  <span className="ml-2 text-gray-600">13%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

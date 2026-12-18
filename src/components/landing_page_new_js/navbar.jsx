import React, { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

export function Navbar() {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login, signup, currentUser } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    try {
      if (isLogin) {
        await login(email, password)
      } else {
        await signup(email, password)
      }
      setShowAuthModal(false)
      if (!isLogin) {
        // If user just signed up, redirect to dashboard
        navigate('/dashboard')
      }
    } catch (error) {
      setError(error.message)
    }
  }
  return (
    <nav className="bg-white shadow-sm border-b border-gray-100">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-polynesian_blue-500 to-moonstone-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <span className="text-2xl font-bold text-polynesian_blue-900">SnapCardsAI</span>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-gray-700 hover:text-polynesian_blue-600 font-medium">
              Features
            </a>
            <a href="#why" className="text-gray-700 hover:text-polynesian_blue-600 font-medium">
              Why?
            </a>
            <a href="#reviews" className="text-gray-700 hover:text-polynesian_blue-600 font-medium">
              Reviews
            </a>
            <a href="#faq" className="text-gray-700 hover:text-polynesian_blue-600 font-medium">
              FAQ
            </a>
          </div>

          {currentUser ? (
            <button 
              onClick={() => navigate('/dashboard')} 
              className="bg-polynesian_blue-600 hover:bg-polynesian_blue-700 text-white px-6 py-2 rounded-lg font-medium"
            >
              Dashboard
            </button>
          ) : (
            <button 
              onClick={() => setShowAuthModal(true)} 
              className="bg-polynesian_blue-600 hover:bg-polynesian_blue-700 text-white px-6 py-2 rounded-lg font-medium"
            >
              Signup/Login
            </button>
          )}
        </div>
      </div>

      {/* Authentication Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-polynesian_blue-900">
                {isLogin ? 'Log In' : 'Sign Up'}
              </h2>
              <button 
                onClick={() => setShowAuthModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  required
                />
              </div>
              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  required
                />
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  className="bg-polynesian_blue-600 hover:bg-polynesian_blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full"
                >
                  {isLogin ? 'Log In' : 'Sign Up'}
                </button>
              </div>
            </form>

            <div className="mt-4 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-polynesian_blue-600 hover:text-polynesian_blue-800 text-sm"
              >
                {isLogin ? 'Need an account? Sign up' : 'Already have an account? Log in'}
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}

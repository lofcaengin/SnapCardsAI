import React, { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  CloseIcon,
  errorText,
  field,
  fieldLabel,
  modalBackdrop,
  modalPanel,
} from '../ModalParts'
import { display, focusRing, primaryButton } from './landing-ui'

// Firebase error codes the form can explain; anything else falls back to the raw message.
const AUTH_ERRORS = {
  'auth/wrong-password': 'Wrong email or password. Check both and try again.',
  'auth/invalid-credential': 'Wrong email or password. Check both and try again.',
  'auth/user-not-found': 'No account uses this email. Create one instead.',
  'auth/email-already-in-use': 'An account already uses this email. Log in instead.',
  'auth/invalid-email': 'Enter a full email address, like name@example.com.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'Could not reach the server. Check your connection and try again.',
}

// mode is 'login' or 'signup'. The parent owns it so every CTA can open the right form.
export function AuthModal({ mode, onModeChange, onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login, signup } = useAuth()
  const isLogin = mode === 'login'
  const title = isLogin ? 'Log in' : 'Create your account'

  // Escape closes the dialog, like the account menu in the app header.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isLogin) {
        await login(email, password)
      } else {
        await signup(email, password)
      }
      onClose()
    } catch (err) {
      setError(AUTH_ERRORS[err.code] || err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={modalBackdrop}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className={`${modalPanel} max-w-md rounded-[24px] font-text`}
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 id="auth-title" className={`${display} text-[28px] leading-[1.15]`}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`-me-3 flex h-11 w-11 items-center justify-center rounded-[10px] text-[#6b7079] hover:text-[#16171a] ${focusRing}`}
          >
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={fieldLabel} htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
              required
            />
          </div>
          <div>
            <label className={fieldLabel} htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
              required
            />
          </div>

          {error && <p className={errorText} role="alert">{error}</p>}

          <button type="submit" disabled={busy} className={`${primaryButton} min-h-12 w-full disabled:opacity-60`}>
            {isLogin ? 'Log in' : 'Create account'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setError('')
              onModeChange(isLogin ? 'signup' : 'login')
            }}
            className={`inline-flex min-h-11 items-center rounded-[10px] px-2 text-[15px] font-medium text-[#16171a] underline decoration-[#d9d9d9] underline-offset-4 hover:decoration-[#16171a] ${focusRing}`}
          >
            {isLogin ? 'No account yet? Create one' : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    </div>
  )
}

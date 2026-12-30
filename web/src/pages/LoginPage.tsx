/**
 * The login screen: email/password sign-in only.
 *
 * OTP login (WhatsApp / email) is intentionally hidden for now.
 */

import { useState } from 'react'
import { Truck, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { Button, Field } from '../components/form'
import { Link, useNavigate } from 'react-router-dom'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (!password) {
      setError('Please enter your password.')
      return
    }

    setBusy(true)
    try {
      await login(trimmedEmail, password)
      navigate('/')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 0) {
          setError('Network request failed. Check your connection and try again.')
        } else if (err.status === 401) {
          setError('Invalid email or password.')
        } else if (err.status === 429) {
          setError('Too many attempts. Please wait before trying again.')
        } else if (err.status === 500) {
          setError('Server error. Please try again later.')
        } else {
          setError(err.message || 'Could not sign in. Try again.')
        }
      } else {
        setError('Could not sign in. Try again.')
      }
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="rounded-2xl bg-brand-600 p-3 text-white shadow-sm">
            <Truck className="h-7 w-7" aria-hidden />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink-900">Yatrik</h1>
          <p className="mt-1 text-sm text-ink-500">
            Fleet management for transport operators
          </p>
        </div>

        <div className="card p-6">
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <Field label="Email address" htmlFor="email">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-ink-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  className="input tnum pl-10"
                  placeholder="john@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </Field>

            <Field label="Password" htmlFor="password">
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-ink-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="input tnum pl-10 pr-10"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-ink-400 hover:text-ink-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </Field>

            {error && <ErrorText>{error}</ErrorText>}

            <Button type="submit" variant="primary" disabled={busy} fullWidth>
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>

            <div className="text-center text-sm">
              <a href="#" className="text-brand-600 hover:text-brand-700">Forgot password?</a>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-ink-600">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="text-brand-600 hover:text-brand-700 font-medium">
              Sign up
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-ink-500">
          One organisation, one ledger. Your data stays in your organisation.
        </p>
      </div>
    </div>
  )
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
      {children}
    </p>
  )
}

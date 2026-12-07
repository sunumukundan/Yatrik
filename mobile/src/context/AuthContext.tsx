/**
 * The mobile session.
 *
 * Uses expo-secure-store for token persistence (more secure than AsyncStorage).
 * The session state is kept in context for easy access across the app.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as SecureStore from 'expo-secure-store'
import { api, onUnauthorized } from '@/lib/api'
import type { AuthResponse, UserRole } from '@/types'

interface Session {
  userId: string
  organisationId: string
  role: UserRole
  assignedFleetId?: string
  licenseSeatActive?: boolean
  orgStatus?: string
}

interface AuthState {
  session: Session | null
  isAuthenticated: boolean
  isLoading: boolean
  requestOtp: (identifier: string, purpose?: 'login' | 'signup', turnstileToken?: string) => Promise<void>
  verifyOtp: (identifier: string, otp: string, name?: string, organisationName?: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, phone: string, organisationName: string) => Promise<void>
  resendOtp: (identifier: string, purpose?: 'login' | 'signup', turnstileToken?: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

const ACCESS_KEY = 'yatrik.accessToken'
const REFRESH_KEY = 'yatrik.refreshToken'

const tokens = {
  async getAccess(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_KEY)
  },
  async getRefresh(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_KEY)
  },
  async set(access: string, refresh: string) {
    await SecureStore.setItemAsync(ACCESS_KEY, access)
    await SecureStore.setItemAsync(REFRESH_KEY, refresh)
  },
  async clear() {
    await SecureStore.deleteItemAsync(ACCESS_KEY)
    await SecureStore.deleteItemAsync(REFRESH_KEY)
  },
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const stored = await tokens.getAccess()
        if (!stored) {
          setIsLoading(false)
          return
        }

        const claims = decodeJwt(stored)
        if (!claims) {
          await tokens.clear()
          setIsLoading(false)
          return
        }

        setSession({
          userId: claims.sub ?? '',
          organisationId: claims.org ?? '',
          role: (claims.role as UserRole) ?? 'ADMIN',
          assignedFleetId: claims.fleet,
          licenseSeatActive: claims.license_active,
          orgStatus: claims.org_status,
        })
      } catch (error) {
        console.error('Failed to restore session:', error)
        await tokens.clear()
      } finally {
        setIsLoading(false)
      }
    }

    restoreSession()
  }, [])

  useEffect(() => {
    return onUnauthorized(() => setSession(null))
  }, [])

  const requestOtp = useCallback(async (identifier: string, _purpose?: 'login' | 'signup', turnstileToken?: string) => {
    const body: Record<string, string> = {}
    if (identifier.includes('@')) {
      body.email = identifier
    } else {
      body.whatsapp = identifier
    }
    // Don't send purpose - backend doesn't use it for OTP request
    const headers: Record<string, string> = {}
    if (turnstileToken) {
      headers['cf-turnstile-response'] = turnstileToken
    }
    await api.post('/auth/otp/request', body, { anonymous: true, headers })
  }, [])

  const resendOtp = useCallback(async (identifier: string, _purpose?: 'login' | 'signup', turnstileToken?: string) => {
    const body: Record<string, string> = {}
    if (identifier.includes('@')) {
      body.email = identifier
    } else {
      body.whatsapp = identifier
    }
    // Don't send purpose - backend doesn't use it for OTP request
    const headers: Record<string, string> = {}
    if (turnstileToken) {
      headers['cf-turnstile-response'] = turnstileToken
    }
    await api.post('/auth/otp/request', body, { anonymous: true, headers })
  }, [])

  const verifyOtp = useCallback(
    async (identifier: string, otp: string, name?: string, organisationName?: string) => {
      const body: Record<string, string> = { otp }
      if (identifier.includes('@')) {
        body.email = identifier
      } else {
        body.whatsapp = identifier
      }
      if (name) body.name = name
      if (organisationName) body.organisationName = organisationName

      const res = await api.post<AuthResponse>('/auth/otp/verify', body, { anonymous: true })
      await tokens.set(res.accessToken, res.refreshToken)
      const claims = decodeJwt(res.accessToken)
      setSession({
        userId: res.userId,
        organisationId: res.organisationId,
        role: res.role,
        assignedFleetId: claims?.fleet,
        licenseSeatActive: claims?.license_active,
        orgStatus: claims?.org_status,
      })
    },
    [],
  )

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<AuthResponse>('/auth/login', { email, password }, { anonymous: true })
    await tokens.set(res.accessToken, res.refreshToken)
    const claims = decodeJwt(res.accessToken)
    setSession({
      userId: res.userId,
      organisationId: res.organisationId,
      role: res.role,
      assignedFleetId: claims?.fleet,
      licenseSeatActive: claims?.license_active,
      orgStatus: claims?.org_status,
    })
  }, [])

  const signup = useCallback(async (email: string, password: string, phone: string, organisationName: string) => {
    const res = await api.post<AuthResponse>('/auth/signup', { email, password, phone, organisationName }, { anonymous: true })
    await tokens.set(res.accessToken, res.refreshToken)
    const claims = decodeJwt(res.accessToken)
    setSession({
      userId: res.userId,
      organisationId: res.organisationId,
      role: res.role,
      assignedFleetId: claims?.fleet,
      licenseSeatActive: claims?.license_active,
      orgStatus: claims?.org_status,
    })
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = await tokens.getRefresh()
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken }, { anonymous: true })
      } catch {
        // Ignore logout errors
      }
    }
    await tokens.clear()
    setSession(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      session,
      isAuthenticated: session !== null,
      isLoading,
      requestOtp,
      verifyOtp,
      login,
      signup,
      resendOtp,
      logout,
    }),
    [session, isLoading, requestOtp, verifyOtp, login, signup, resendOtp, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside an AuthProvider')
  return ctx
}

interface Claims {
  sub?: string
  org?: string
  role?: string
  exp?: number
  fleet?: string
  license_active?: boolean
  org_status?: string
  created_by?: string
  iat?: number
}

function decodeJwt(token: string): Claims | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(payload)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    )
    return JSON.parse(json) as Claims
  } catch {
    return null
  }
}
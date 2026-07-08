// src/contexts/AuthContext.tsx
'use client'

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: number
  username: string
  name: string
  role: 'STAFF' | 'OWNER'
}

interface AuthContextType {
  user: User | null
  login: (username: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  loading: boolean
  logoutLoading: boolean
  isAuthenticated: boolean
  isLoggingOut: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const router = useRouter()
  const logoutInProgress = useRef(false)

  const checkAuth = useCallback(async () => {
    // Don't check auth if logout is in progress
    if (logoutInProgress.current) {
      return
    }

    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      })

      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
      } else if (response.status === 401 || response.status === 403) {
        // Token really is invalid/expired — log out
        if (!logoutInProgress.current) {
          setUser(null)
        }
      }
      // Other statuses (e.g. 500) are server problems, not an expired session — keep current state
    } catch (error) {
      // Network error (waking from sleep, flaky connection) — keep the session,
      // the cookie is likely still valid. Do NOT kick the user to /login.
      console.error('Auth check failed (network), keeping session:', error)
    } finally {
      if (!logoutInProgress.current) {
        setLoading(false)
      }
    }
  }, [])

  // Check if user is already authenticated on mount
  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies for authentication
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (response.ok) {
        setUser(data.user)
        return true
      } else {
        console.error('Login failed:', data.error)
        return false
      }
    } catch (error) {
      console.error('Login error:', error)
      return false
    }
  }, [])

  const logout = useCallback(async () => {
    // Prevent multiple logout attempts using ref
    if (logoutInProgress.current || logoutLoading) {
      return
    }

    try {
      // Set both ref and state to prevent race conditions
      logoutInProgress.current = true
      setLogoutLoading(true)

      // ต้องรอ API ลบ httpOnly cookie ให้เสร็จก่อนค่อย redirect
      // (JS ลบ httpOnly cookie เองไม่ได้ และถ้า redirect ก่อน cookie ถูกลบ
      //  middleware จะเห็นว่ายัง login อยู่ แล้วเด้งกลับเข้า dashboard)
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate'
          }
        })
      } catch (error) {
        console.error('Logout API error:', error)
      }

      // Clear frontend state
      setUser(null)
      try {
        localStorage.clear()
        sessionStorage.clear()
      } catch (error) {
        console.error('Error clearing storage:', error)
      }

      router.replace('/login')
    } catch (error) {
      console.error('Logout error:', error)
      setUser(null)
      window.location.href = '/login'
    } finally {
      // Reset logout state after a delay
      setTimeout(() => {
        setLogoutLoading(false)
        logoutInProgress.current = false
      }, 1000)
    }
  }, [logoutLoading, router])

  const value: AuthContextType = {
    user,
    login,
    logout,
    loading,
    logoutLoading,
    isAuthenticated: !!user,
    isLoggingOut: logoutLoading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
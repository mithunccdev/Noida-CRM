import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AuthContext = createContext(null)

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api')

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('crm_token'))
  const [loading, setLoading] = useState(true)

  // Validate token on mount / page refresh (with automatic refresh token fallback)
  useEffect(() => {
    const validateToken = async () => {
      const stored = localStorage.getItem('crm_token')
      const refreshStored = localStorage.getItem('crm_refresh_token')
      if (!stored && !refreshStored) { setLoading(false); return }

      try {
        if (stored) {
          const res = await fetch(`${API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${stored}` }
          })
          if (res.ok) {
            const userData = await res.json()
            setUser(userData)
            setToken(stored)
            return
          }
        }
        if (refreshStored) {
          const rRes = await fetch(`${API_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: refreshStored }),
          })
          if (rRes.ok) {
            const rData = await rRes.json()
            localStorage.setItem('crm_token', rData.token)
            if (rData.refreshToken) localStorage.setItem('crm_refresh_token', rData.refreshToken)
            setToken(rData.token)
            setUser(rData.user)
            return
          }
        }
        localStorage.removeItem('crm_token')
        localStorage.removeItem('crm_refresh_token')
        setToken(null)
        setUser(null)
      } catch {
        localStorage.removeItem('crm_token')
        localStorage.removeItem('crm_refresh_token')
        setToken(null)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    validateToken()
  }, [])

  const login = useCallback(async (username, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || 'Login failed')

    localStorage.setItem('crm_token', data.token)
    if (data.refreshToken) localStorage.setItem('crm_refresh_token', data.refreshToken)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || 'Registration failed')

    localStorage.setItem('crm_token', data.token)
    if (data.refreshToken) localStorage.setItem('crm_refresh_token', data.refreshToken)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const stored = localStorage.getItem('crm_token')
    const res = await fetch(`${API_URL}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(stored ? { Authorization: `Bearer ${stored}` } : {}),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || 'Failed to change password')
    return data
  }, [])

  const logout = useCallback(async () => {
    const stored = localStorage.getItem('crm_token')
    if (stored) {
      fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${stored}` },
      }).catch(() => {})
    }
    localStorage.removeItem('crm_token')
    localStorage.removeItem('crm_refresh_token')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, changePassword, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

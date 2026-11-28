import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authService from '../services/auth.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')

  const clearSession = useCallback(() => {
    localStorage.removeItem('lectureloop-token')
    setUser(null)
    setStatus('ready')
  }, [])

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null)
      setStatus('ready')
    }
    window.addEventListener('lectureloop:unauthorized', onUnauthorized)
    const token = localStorage.getItem('lectureloop-token')
    if (!token) {
      setStatus('ready')
    } else {
      authService.getCurrentUser()
        .then((result) => setUser(result.user))
        .catch(() => clearSession())
        .finally(() => setStatus('ready'))
    }
    return () => window.removeEventListener('lectureloop:unauthorized', onUnauthorized)
  }, [clearSession])

  const saveAuth = useCallback((result) => {
    localStorage.setItem('lectureloop-token', result.token)
    setUser(result.user)
    setStatus('ready')
  }, [])

  const login = useCallback(async (payload) => saveAuth(await authService.login(payload)), [saveAuth])
  const register = useCallback(async (payload) => saveAuth(await authService.register(payload)), [saveAuth])
  const logout = useCallback(() => {
    localStorage.removeItem('lectureloop-token')
    setUser(null)
    setStatus('ready')
  }, [])

  const value = useMemo(() => ({ user, status, isAuthenticated: Boolean(user), login, register, logout, setUser }), [user, status, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

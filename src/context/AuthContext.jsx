import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api from '../lib/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mm_user')) } catch { return null }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('mm_access_token')
    if (!token) { setLoading(false); return }

    api.get('/api/auth/me')
      .then(res => {
        const userData = res.data.data
        setUser(userData)
        localStorage.setItem('mm_user', JSON.stringify(userData))
      })
      .catch((err) => {
        // FIX: If /api/auth/me fails with 401 because the access token expired,
        // the axios interceptor will try to refresh automatically using the refresh token.
        // If refresh also fails (refresh token expired too), interceptor redirects to /login.
        // We only clear state here for non-401 errors (e.g. network error with no refresh token).
        if (err.response?.status !== 401) {
          localStorage.removeItem('mm_access_token')
          localStorage.removeItem('mm_refresh_token')
          localStorage.removeItem('mm_user')
          setUser(null)
        }
        // For 401: interceptor handles it — either refreshes the token or redirects to login.
        // Do NOT clear state here; let the interceptor do its job.
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password })
    const { accessToken, refreshToken, user: u } = res.data.data
    localStorage.setItem('mm_access_token', accessToken)
    localStorage.setItem('mm_refresh_token', refreshToken)
    localStorage.setItem('mm_user', JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  // FIX: Removed the `await api.post('/api/auth/logout')` call.
  // The backend has NO /api/auth/logout endpoint — it was throwing
  // "NoResourceFoundException: No static resource api/auth/logout" in the backend logs.
  // JWT is stateless — logout is purely client-side: just delete the tokens.
  // The access token will expire naturally (1 hour TTL).
  const logout = useCallback(() => {
    localStorage.removeItem('mm_access_token')
    localStorage.removeItem('mm_refresh_token')
    localStorage.removeItem('mm_user')
    setUser(null)
    window.location.href = '/login'
  }, [])

  const hasRole = useCallback((role) => {
    if (!user) return false
    const hierarchy = { ADMIN: 3, MANAGER: 2, STAFF: 1 }
    return (hierarchy[user.role] || 0) >= (hierarchy[role] || 0)
  }, [user])

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      logout,
      hasRole,
      isAdmin: user?.role === 'ADMIN',
      isManager: hasRole('MANAGER'),
      isStaff: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (ctx === null) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
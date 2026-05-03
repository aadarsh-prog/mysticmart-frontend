import axios from 'axios'
import toast from 'react-hot-toast'

const baseURL = import.meta.env.VITE_BACKEND_URL
const api = axios.create({ baseURL })

// Attach JWT token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('mm_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(p => error ? p.reject(error) : p.resolve(token))
  failedQueue = []
}

const clearAuthAndRedirect = () => {
  localStorage.removeItem('mm_access_token')
  localStorage.removeItem('mm_refresh_token')
  localStorage.removeItem('mm_user')
  window.location.href = '/login'
}

// Deduplicate toasts
const shownToasts = new Set()
const toastOnce = (id, message, type = 'error') => {
  if (shownToasts.has(id)) return
  shownToasts.add(id)
  toast[type](message)
  setTimeout(() => shownToasts.delete(id), 5000)
}

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config

    if (err.response?.status === 401 && !original._retry) {
      // FIX: Only skip refresh for login and refresh endpoints themselves.
      // /api/auth/me SHOULD trigger a refresh if the access token is expired.
      const isLoginEndpoint = original.url?.includes('/api/auth/login')
      const isRefreshEndpoint = original.url?.includes('/api/auth/refresh')

      if (isLoginEndpoint || isRefreshEndpoint) {
        // Bad credentials or expired refresh token — go straight to login
        if (isRefreshEndpoint) clearAuthAndRedirect()
        return Promise.reject(err)
      }

      // Queue up requests while refresh is in progress
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        }).catch(e => Promise.reject(e))
      }

      original._retry = true
      isRefreshing = true
      const refreshToken = localStorage.getItem('mm_refresh_token')

      if (!refreshToken) {
        isRefreshing = false
        clearAuthAndRedirect()
        return Promise.reject(err)
      }

      try {
        // Use plain axios (not our api instance) to avoid interceptor loop
        const res = await axios.post('/api/auth/refresh', { refreshToken })
        const { accessToken, refreshToken: newRefresh } = res.data.data
        localStorage.setItem('mm_access_token', accessToken)
        if (newRefresh) localStorage.setItem('mm_refresh_token', newRefresh)
        processQueue(null, accessToken)
        original.headers.Authorization = `Bearer ${accessToken}`
        return api(original)
      } catch (e) {
        processQueue(e, null)
        clearAuthAndRedirect()
        return Promise.reject(e)
      } finally {
        isRefreshing = false
      }
    }

    // Global error toasts for non-401 errors
    if (err.response?.status === 403) {
      toastOnce('403', 'Access denied — insufficient permissions')
    } else if (err.response?.status >= 500) {
      toastOnce('500', 'Server error. Please try again.')
    } else if (!err.response) {
      toastOnce('network', 'Cannot reach server. Is the backend running?')
    }

    return Promise.reject(err)
  }
)

export default api

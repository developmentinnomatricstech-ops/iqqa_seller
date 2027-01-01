import axios from 'axios'

export const role = 'SELLER'
const authContext = { role, client: 'web' }
const options = {
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 12000,
  withCredentials: true,
  headers: { Accept: 'application/json' },
}

export const authClient = axios.create(options)
export const apiClient = axios.create(options)
let accessToken
let pendingRefresh
let sessionVersion = 0

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token) {
  accessToken = token
  sessionVersion += 1
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('iqqa-auth-changed', { detail: { hasToken: Boolean(token) } }))
  }
}

export function apiMessage(error) {
  if (!error.response && error.code !== 'ERR_CANCELED' && typeof navigator !== 'undefined' && !navigator.onLine) {
    window.dispatchEvent(new Event('iqqa-offline'))
  }
  const data = error.response?.data
  const response = data?.error
  const details = Array.isArray(response?.details)
    ? response.details.map((item) => item?.message).filter(Boolean).join(' ')
    : ''
  return details || response?.message || data?.message || (error.response ? 'The request could not be completed.' : 'Could not reach the server. Check your connection and try again.')
}

export function refreshSession() {
  if (!pendingRefresh) {
    const version = sessionVersion
    pendingRefresh = authClient.post('/auth/refresh', authContext)
      .then(({ data }) => {
        if (version === sessionVersion) {
          accessToken = data.data.accessToken
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('iqqa-token-refreshed', { detail: { hasToken: Boolean(accessToken) } }))
          }
        }
        return data.data
      })
      .finally(() => { pendingRefresh = null })
  }
  return pendingRefresh
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

apiClient.interceptors.response.use((response) => response, async (error) => {
  const request = error.config
  if (error.response?.status !== 401 || !request || request._retried) throw new Error(apiMessage(error))
  request._retried = true
  const version = sessionVersion
  try {
    if (!accessToken || request.headers.Authorization === `Bearer ${accessToken}`) await refreshSession()
  } catch (failure) {
    if (failure.response?.status === 401 && sessionVersion === version) {
      setAccessToken(null)
      window.dispatchEvent(new Event('iqqa-session-expired'))
    }
    throw new Error(apiMessage(failure))
  }
  if (version !== sessionVersion || !accessToken) throw new Error('Your session changed. Sign in again.')
  return apiClient(request)
})

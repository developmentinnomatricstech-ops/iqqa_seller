import { apiClient, apiMessage, authClient, refreshSession, role, setAccessToken } from '../../services/apiClient'

function parseRetryAfter(error) {
  const header = error.response?.headers?.['retry-after']
  if (!header) return null
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds)
  const dateMs = Date.parse(header)
  if (!Number.isNaN(dateMs)) {
    const diff = Math.ceil((dateMs - Date.now()) / 1000)
    return diff > 0 ? diff : null
  }
  return null
}

function authError(error) {
  const failure = new Error(apiMessage(error))
  failure.code = error.response?.data?.error?.code
  failure.status = error.response?.status
  failure.retryAfter = parseRetryAfter(error)
  return failure
}

export async function readSession() {
  try { return await refreshSession() }
  catch (error) {
    if (error.response?.status === 401) return null
    throw new Error(apiMessage(error))
  }
}

export async function login(identifier, password) {
  try {
    const { data } = await authClient.post('/auth/login', { identifier, password, role, client: 'web' })
    return data.data
  } catch (error) { throw authError(error) }
}

export async function requestOtp({ email, purpose }) {
  try {
    const { data } = await authClient.post('/auth/otp/request', { email: email.trim(), role, purpose })
    return data.data
  } catch (error) { throw authError(error) }
}

export async function verifyOtp({ email, purpose, otp }) {
  try {
    const { data } = await authClient.post('/auth/otp/verify', {
      email: email.trim(),
      role,
      purpose,
      otp: String(otp),
    })
    return data.data
  } catch (error) { throw authError(error) }
}

export async function registerSeller(fields) {
  try {
    const { data } = await authClient.post('/auth/register-seller', {
      ...fields,
      email: fields.email.trim(),
      client: 'web',
    })
    return data.data
  } catch (error) { throw authError(error) }
}

export async function resetPassword({ email, resetToken, newPassword }) {
  try {
    await authClient.post('/auth/password/reset', {
      email: email.trim(),
      role,
      resetToken,
      newPassword,
    })
    setAccessToken(null)
  } catch (error) { throw authError(error) }
}

export async function logout() {
  try {
    await authClient.post('/auth/logout', { role, client: 'web' })
    setAccessToken(null)
  } catch (error) { throw new Error(apiMessage(error)) }
}

export async function getProfile() {
  const { data } = await apiClient.get('/auth/me')
  return data.data
}

export async function saveProfile(values) {
  const { data } = await apiClient.patch('/auth/me', values)
  return data.data
}

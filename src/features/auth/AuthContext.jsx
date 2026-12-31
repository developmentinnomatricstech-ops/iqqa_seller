import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { BrandedLoader } from '../../components/Skeletons'
import { Button, ConfirmDialog } from '../../components/ui'
import { setAccessToken } from '../../services/apiClient'
import { getProfile, login, logout, readSession, registerSeller, saveProfile } from './auth.service'

const AuthContext = createContext(null)

function applySession(value) {
  setAccessToken(value?.accessToken)
  return value ? { user: value.user } : null
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [confirmingSignOut, setConfirmingSignOut] = useState(false)

  useEffect(() => {
    let active = true
    readSession().then((value) => {
      if (active) setSession(applySession(value))
    }).catch((failure) => {
      if (active) setError(failure.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    const expired = () => setSession(applySession(null))
    window.addEventListener('iqqa-session-expired', expired)
    return () => {
      active = false
      window.removeEventListener('iqqa-session-expired', expired)
    }
  }, [retry])

  async function signOut() {
    try {
      await logout()
      setSession(applySession(null))
    } catch (failure) {
      toast.error(failure.message)
      throw failure
    }
  }

  return <AuthContext.Provider value={{
    session, loading, error,
    retry: () => { setError(''); setLoading(true); setRetry((attempt) => attempt + 1) },
    signIn: async (identifier, password) => setSession(applySession(await login(identifier, password))),
    registerSeller: async (fields) => setSession(applySession(await registerSeller(fields))),
    clearSession: () => setSession(applySession(null)),
    signOut,
    requestSignOut: () => setConfirmingSignOut(true),
    loadProfile: getProfile,
    updateProfile: async (values) => {
      const user = await saveProfile(values)
      setSession((current) => current?.user.id === user.id ? { user: { ...current.user, ...user } } : current)
      return user
    },
  }}>
    {children}
    {confirmingSignOut && <ConfirmDialog
      title="Log out?"
      message="You’ll need to sign in again to access your seller workspace."
      action="Okay"
      onClose={() => setConfirmingSignOut(false)}
      onConfirm={signOut}
    />}
  </AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export function SessionStatus({ loading, error, retry }) {
  return <div className="grid min-h-dvh place-items-center bg-page p-4">
    <div className="panel w-full max-w-sm p-6 text-center text-sm">
      {loading ? <BrandedLoader label="Checking your session…" /> : <>
        <p role="alert" className="mb-4 text-red-700 dark:text-red-400">{error}</p>
        <Button onClick={retry}>Try again</Button>
      </>}
    </div>
  </div>
}

export function ProtectedRoute() {
  const auth = useAuth()
  const location = useLocation()
  if (auth.loading || auth.error) return <SessionStatus {...auth} />
  return auth.session ? <Outlet /> : <Navigate to="/login" state={{ from: location }} replace />
}

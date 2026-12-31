import { ArrowRight, Lock, LockKeyhole, Mail } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Field, Form } from '../../components/ui'
import { ThemeToggle } from '../../services/ThemeContext'
import { SessionStatus, useAuth } from './AuthContext'

export default function LoginPage() {
  const auth = useAuth()
  const { session, signIn } = auth
  const location = useLocation()
  const destination = location.state?.from
  if (auth.loading || auth.error) return <SessionStatus {...auth} />
  if (session) return <Navigate replace to={destination || '/'} />

  return <main className="relative grid min-h-dvh place-items-center bg-page p-5">
    <ThemeToggle className="fixed right-4 top-4" />
    <div className="panel w-full max-w-md border-t-4 border-t-accent p-7 sm:p-9">
      <div className="mb-7 flex items-center gap-3 border-b border-line pb-5">
        <img className="size-11 rounded-xl ring-1 ring-line" src="/images/iqqa-logo.png" alt="IQQA" />
        <div><p className="text-sm font-bold tracking-tight text-ink">IQQA Seller</p><p className="text-xs text-muted">Seller workspace</p></div>
      </div>
      <span className="mb-4 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
        <LockKeyhole size={20} aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Sign in</h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">Sign in with your IQQA account.</p>
      <Form onSave={(values) => signIn(values.get('email'), values.get('password'))} label={<>Sign in <ArrowRight size={16} /></>} success="Signed in">
        <Field full icon={Mail} label="Email address" name="email" type="email" autoComplete="username" required />
        <Field full icon={Lock} label="Password" name="password" type="password" autoComplete="current-password" maxLength={72} required />
      </Form>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <Link className="subtle-link" to="/register">Create a seller account</Link>
        <Link className="subtle-link text-muted hover:text-accent" to="/forgot-password">Forgot password?</Link>
      </div>
    </div>
  </main>
}

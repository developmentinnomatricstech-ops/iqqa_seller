import { ArrowRight, Lock, Mail, Phone, User } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { Field, Form } from '../../components/ui'
import { ThemeToggle } from '../../services/ThemeContext'
import { SessionStatus, useAuth } from '../auth/AuthContext'

export default function RegistrationPage() {
  const auth = useAuth()
  if (auth.loading || auth.error) return <SessionStatus {...auth} />
  if (auth.session) return <Navigate to="/onboarding" replace />

  return <main className="relative grid min-h-dvh place-items-center bg-page p-5">
    <ThemeToggle className="fixed right-4 top-4" />
    <section className="panel w-full max-w-lg border-t-4 border-t-accent p-7 sm:p-9">
      <div className="mb-6 border-b border-line pb-5">
        <img className="size-11 rounded-xl ring-1 ring-line" src="/images/iqqa-logo.png" alt="IQQA" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Create a seller account</h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">Register to submit your shop for manual review.</p>
      <Form label={<>Create account <ArrowRight size={16} /></>} success="Seller account created" onSave={(values) => auth.registerSeller({
        name: values.get('name'), email: values.get('email'), phone: values.get('phone'), password: values.get('password'),
      })}>
        <Field icon={User} label="Full name" name="name" autoComplete="name" maxLength={100} required />
        <Field icon={Phone} label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={24} required />
        <Field icon={Mail} label="Email" name="email" type="email" autoComplete="email" required full />
        <Field icon={Lock} label="Password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required full />
      </Form>
      <div className="mt-5 border-t border-line pt-4">
        <Link className="subtle-link" to="/login">Already registered? Sign in</Link>
      </div>
    </section>
  </main>
}

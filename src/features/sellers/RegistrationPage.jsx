import { useState } from 'react'
import { ArrowLeft, ArrowRight, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Button, Field, Form } from '../../components/ui'
import { ThemeToggle } from '../../services/ThemeContext'
import { SessionStatus, useAuth } from '../auth/AuthContext'
import { OtpStepFields, useCooldown } from '../auth/OtpVerification'
import { requestOtp, verifyOtp } from '../auth/auth.service'

export default function RegistrationPage() {
  const auth = useAuth()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' })
  const [otp, setOtp] = useState('')
  const [verified, setVerified] = useState(null)
  const [resending, setResending] = useState(false)
  const [resendError, setResendError] = useState('')
  const [cooldown, startCooldown] = useCooldown(0)

  if (auth.loading || auth.error) return <SessionStatus {...auth} />
  if (auth.session) return <Navigate to="/onboarding" replace />

  const normalizedEmail = form.email.trim()
  const hasValidToken = Boolean(
    verified?.token &&
    verified.email === normalizedEmail &&
    Date.now() < verified.expiresAt,
  )

  async function sendSignupOtp(targetEmail) {
    try {
      await requestOtp({ email: targetEmail, purpose: 'SIGNUP' })
      startCooldown(60)
      toast.success('Verification code sent to your email')
    } catch (failure) {
      if (failure.retryAfter) startCooldown(failure.retryAfter)
      throw failure
    }
  }

  async function handleSubmit() {
    setResendError('')
    if (step === 0) {
      if (hasValidToken) {
        try {
          await auth.registerSeller({ ...form, email: normalizedEmail, verificationToken: verified.token })
          toast.success('Seller account created')
          return
        } catch (failure) {
          if (failure.code === 'INVALID_VERIFICATION_TOKEN') {
            setVerified(null)
          } else {
            throw failure
          }
        }
      }
      await sendSignupOtp(normalizedEmail)
      setOtp('')
      setStep(1)
      return
    }

    let token = hasValidToken ? verified.token : null
    if (!token) {
      if (!/^\d{6}$/.test(otp)) throw new Error('Enter the 6-digit verification code.')
      const result = await verifyOtp({ email: normalizedEmail, purpose: 'SIGNUP', otp })
      const expiresIn = Number(result.expiresIn) || 600
      token = result.verificationToken
      setVerified({ token, email: normalizedEmail, expiresAt: Date.now() + expiresIn * 1000 })
    }

    try {
      await auth.registerSeller({ ...form, email: normalizedEmail, verificationToken: token })
      toast.success('Seller account created')
    } catch (failure) {
      if (failure.code === 'INVALID_VERIFICATION_TOKEN') {
        setVerified(null)
        setOtp('')
      }
      throw failure
    }
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return
    setResending(true)
    setResendError('')
    try {
      await sendSignupOtp(normalizedEmail)
      setOtp('')
      setVerified(null)
    } catch (failure) {
      setResendError(failure.message)
    } finally {
      setResending(false)
    }
  }

  return <main className="relative grid min-h-dvh place-items-center bg-page p-5">
    <ThemeToggle className="fixed right-4 top-4" />
    <section className="panel w-full max-w-lg border-t-4 border-t-accent p-7 sm:p-9">
      <div className="mb-6 flex items-center justify-between gap-3 border-b border-line pb-5">
        <img className="size-11 rounded-xl ring-1 ring-line" src="/images/iqqa-logo.png" alt="IQQA" />
        <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink">{step + 1} / 2</span>
      </div>
      {step === 1 && <span className="mb-4 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
        <ShieldCheck size={20} aria-hidden="true" />
      </span>}
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {step === 0 ? 'Create a seller account' : 'Verify your email'}
      </h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">
        {step === 0
          ? 'Register to submit your shop for manual review.'
          : 'Enter the 6-digit verification code sent to complete registration.'}
      </p>

      {resendError && <p role="alert" className="alert-error mb-4">{resendError}</p>}

      <Form
        key={step}
        label={step === 0
          ? (hasValidToken ? <>Create account <ArrowRight size={16} /></> : <>Continue <ArrowRight size={16} /></>)
          : <>Verify &amp; create account <ArrowRight size={16} /></>}
        success={null}
        onSave={handleSubmit}
        footerLeft={step === 1 && <Button onClick={() => { setResendError(''); setStep(0) }}>
          <ArrowLeft size={15} aria-hidden="true" /> Edit details
        </Button>}>
        {step === 0 && <>
          <Field icon={User} label="Full name" name="name" autoComplete="name" maxLength={100} required
            value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          <Field icon={Phone} label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={24} required
            value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
          <Field icon={Mail} label="Email" name="email" type="email" autoComplete="email" required full
            value={form.email} onChange={(event) => {
              const nextEmail = event.target.value
              setForm((current) => ({ ...current, email: nextEmail }))
              if (verified && verified.email !== nextEmail.trim()) setVerified(null)
            }} />
          <Field icon={Lock} label="Password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required full
            value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
        </>}
        {step === 1 && (
          <OtpStepFields
            email={normalizedEmail}
            otp={otp}
            onOtpChange={setOtp}
            cooldown={cooldown}
            resending={resending}
            onResend={handleResend}
          />
        )}
      </Form>
      <div className="mt-5 border-t border-line pt-4">
        <Link className="subtle-link" to="/login">Already registered? Sign in</Link>
      </div>
    </section>
  </main>
}

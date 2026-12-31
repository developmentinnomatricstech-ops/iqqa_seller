import { useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Button, Field, Form } from '../../components/ui'
import { ThemeToggle } from '../../services/ThemeContext'
import { SessionStatus, useAuth } from './AuthContext'
import { OtpStepFields, useCooldown } from './OtpVerification'
import { requestOtp, resetPassword, verifyOtp } from './auth.service'

export default function ForgotPasswordPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetState, setResetState] = useState(null)
  const [resending, setResending] = useState(false)
  const [resendError, setResendError] = useState('')
  const [cooldown, startCooldown, resetCooldown] = useCooldown(0)

  if (auth.loading || auth.error) return <SessionStatus {...auth} />

  async function sendResetOtp(targetEmail) {
    try {
      await requestOtp({ email: targetEmail, purpose: 'PASSWORD_RESET' })
      startCooldown(60)
      toast.success('Verification code sent to your email')
    } catch (failure) {
      if (failure.retryAfter) startCooldown(failure.retryAfter)
      throw failure
    }
  }

  async function handleStep(values) {
    setResendError('')
    if (step === 0) {
      const normalized = email.trim()
      if (!normalized) throw new Error('Enter your email address.')
      setEmail(normalized)
      await sendResetOtp(normalized)
      setOtp('')
      setResetState(null)
      setStep(1)
      return
    }

    if (step === 1) {
      if (!/^\d{6}$/.test(otp)) throw new Error('Enter the 6-digit verification code.')
      const result = await verifyOtp({ email, purpose: 'PASSWORD_RESET', otp })
      const expiresIn = Number(result.expiresIn) || 600
      setResetState({ token: result.resetToken, expiresAt: Date.now() + expiresIn * 1000 })
      setStep(2)
      return
    }

    const newPassword = values.get('newPassword')
    const confirmPassword = values.get('confirmPassword')
    if (newPassword !== confirmPassword) throw new Error('Passwords do not match.')
    if (!resetState?.token || Date.now() >= resetState.expiresAt) {
      setResetState(null)
      setOtp('')
      setStep(1)
      throw new Error('Your reset session expired. Verify a new code to continue.')
    }

    try {
      await resetPassword({ email, resetToken: resetState.token, newPassword })
    } catch (failure) {
      if (failure.code === 'INVALID_VERIFICATION_TOKEN') {
        setResetState(null)
        setOtp('')
        setStep(1)
      }
      throw failure
    }

    auth.clearSession()
    toast.success('Password reset successfully. Sign in with your new password.')
    navigate('/login', { replace: true })
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return
    setResending(true)
    setResendError('')
    try {
      await sendResetOtp(email)
      setOtp('')
      setResetState(null)
    } catch (failure) {
      setResendError(failure.message)
    } finally {
      setResending(false)
    }
  }

  const titles = ['Forgot password', 'Verify your email', 'Set new password']
  const descriptions = [
    'Enter your registered seller email to receive a 6-digit verification code.',
    'Verify the code sent to your email address to reset your password.',
    'Create a new password for your seller account.',
  ]

  return <main className="relative grid min-h-dvh place-items-center bg-page p-5">
    <ThemeToggle className="fixed right-4 top-4" />
    <div className="panel w-full max-w-md border-t-4 border-t-accent p-7 sm:p-9">
      <div className="mb-6 flex items-center justify-between gap-3 border-b border-line pb-5">
        <div className="flex items-center gap-3">
          <img className="size-11 rounded-xl ring-1 ring-line" src="/images/iqqa-logo.png" alt="IQQA" />
          <div><p className="text-sm font-bold tracking-tight text-ink">IQQA Seller</p><p className="text-xs text-muted">Seller workspace</p></div>
        </div>
        <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink">{step + 1} / 3</span>
      </div>

      <span className="mb-4 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
        {step === 2 ? <CheckCircle2 size={20} aria-hidden="true" /> : <KeyRound size={20} aria-hidden="true" />}
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{titles[step]}</h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">{descriptions[step]}</p>

      {resendError && <p role="alert" className="alert-error mb-4">{resendError}</p>}

      <Form
        key={step}
        onSave={handleStep}
        success={null}
        label={step === 0
          ? <>Send code <ArrowRight size={16} /></>
          : step === 1
            ? <>Verify code <ArrowRight size={16} /></>
            : <>Reset password <ArrowRight size={16} /></>}
        footerLeft={step > 0 && <Button onClick={() => {
          setResendError('')
          if (step === 1) {
            setOtp('')
            resetCooldown()
            setStep(0)
          } else {
            setStep(1)
          }
        }}>
          <ArrowLeft size={15} aria-hidden="true" /> {step === 1 ? 'Change email' : 'Back'}
        </Button>}>
        {step === 0 && (
          <Field full icon={Mail} label="Email address" name="email" type="email" autoComplete="email" required
            value={email} onChange={(event) => setEmail(event.target.value)} />
        )}
        {step === 1 && (
          <OtpStepFields
            email={email}
            otp={otp}
            onOtpChange={setOtp}
            cooldown={cooldown}
            resending={resending}
            onResend={handleResend}
          />
        )}
        {step === 2 && <>
          <Field full icon={Lock} label="New password" name="newPassword" type="password"
            autoComplete="new-password" minLength={8} maxLength={72} required />
          <Field full icon={Lock} label="Confirm new password" name="confirmPassword" type="password"
            autoComplete="new-password" minLength={8} maxLength={72} required />
        </>}
      </Form>

      <div className="mt-5 border-t border-line pt-4">
        <Link className="subtle-link" to="/login">Back to sign in</Link>
      </div>
    </div>
  </main>
}

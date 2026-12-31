import { useEffect, useState } from 'react'
import { KeyRound, Loader2, Mail, RefreshCw } from 'lucide-react'
import { Button } from '../../components/ui'

export function useCooldown(initial = 0) {
  const [seconds, setSeconds] = useState(initial)

  useEffect(() => {
    if (seconds <= 0) return
    const timer = setInterval(() => {
      setSeconds((current) => (current > 1 ? current - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [seconds > 0])

  const start = (duration = 60) => setSeconds(Math.max(1, Math.ceil(Number(duration) || 60)))
  const reset = () => setSeconds(0)
  return [seconds, start, reset]
}

export function OtpStepFields({ email, otp, onOtpChange, cooldown, resending, onResend }) {
  return <div className="space-y-4 sm:col-span-2">
    <div className="flex items-start gap-3 rounded-xl border border-accent/25 bg-accent-soft/65 p-3.5 text-sm text-ink">
      <Mail size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-medium">Enter the 6-digit code sent to <strong className="break-all font-bold">{email}</strong>.</p>
        <p className="mt-0.5 text-xs text-muted">The code expires in 5 minutes.</p>
      </div>
    </div>

    <label className="block">
      <span className="field-label inline-flex items-center gap-1.5">
        <span>6-digit verification code<span className="ml-0.5 text-accent" aria-hidden="true">*</span></span>
      </span>
      <div className="relative">
        <KeyRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          className="control pl-9.5 text-center text-lg font-bold tracking-[0.45em] tabular-nums placeholder:tracking-[0.45em]"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          placeholder="000000"
          value={otp}
          onChange={(event) => onOtpChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
        />
      </div>
    </label>

    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
      <span>Didn&apos;t receive the code?</span>
      <Button
        variant="ghost"
        className="min-h-8 px-3 py-1 text-xs"
        disabled={cooldown > 0 || resending}
        onClick={onResend}>
        {resending
          ? <><Loader2 size={13} className="animate-spin text-accent" aria-hidden="true" /> Sending…</>
          : cooldown > 0
            ? <span className="tabular-nums">Resend code in {cooldown}s</span>
            : <><RefreshCw size={13} aria-hidden="true" /> Resend code</>}
      </Button>
    </div>
  </div>
}

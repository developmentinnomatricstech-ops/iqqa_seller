import { useEffect, useState } from 'react'
import { Check, Clock, Copy, KeyRound, Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '../../components/ui'

function formatRemaining(ms) {
  if (ms <= 0) return '00:00'
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function PickupOtpCard({ otp, orderNumber, onRegenerate, regenerating = false, compact = false }) {
  const expiresMs = otp?.expiresAt ? new Date(otp.expiresAt).getTime() : 0
  const [totalMs, setTotalMs] = useState(() => Math.max(1000, expiresMs - Date.now()))
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, expiresMs - Date.now()))
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const target = otp?.expiresAt ? new Date(otp.expiresAt).getTime() : 0
    const initial = Math.max(0, target - Date.now())
    setTotalMs(Math.max(1000, initial))
    setRemainingMs(initial)
    if (!target) return
    const timer = setInterval(() => {
      setRemainingMs(Math.max(0, target - Date.now()))
    }, 1000)
    return () => clearInterval(timer)
  }, [otp?.code, otp?.expiresAt])

  if (!otp?.code) return null

  const expired = remainingMs <= 0
  const lowTime = !expired && remainingMs <= 60_000
  const pct = expired ? 0 : Math.min(100, Math.max(4, Math.round((remainingMs / totalMs) * 100)))
  const digits = String(otp.code).trim().split('')

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(String(otp.code))
      setCopied(true)
      toast.success('Pickup OTP copied')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Could not copy OTP')
    }
  }

  return <div role="status" className={`enter relative w-full overflow-hidden rounded-2xl border transition-colors ${expired
    ? 'border-rose-300 bg-rose-50/70 dark:border-rose-900/70 dark:bg-rose-950/35'
    : 'border-accent/35 bg-gradient-to-br from-accent-soft/85 via-surface to-surface dark:from-accent-soft/45 dark:via-surface dark:to-surface'} ${compact ? 'p-3.5' : 'p-4 sm:p-5'}`}>
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <span className={`grid shrink-0 place-items-center rounded-xl border ${compact ? 'size-8' : 'size-9'} ${expired
          ? 'border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300'
          : 'border-accent/30 bg-accent text-white shadow-xs'}`}>
          <KeyRound size={compact ? 15 : 16} aria-hidden="true" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.07em] text-ink">
              {orderNumber ? `Order #${orderNumber} · Pickup OTP` : 'Rider pickup OTP'}
            </p>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${expired
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
              : lowTime
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'}`}>
              <Clock size={11} aria-hidden="true" />
              {expired ? 'Expired' : formatRemaining(remainingMs)}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {expired ? 'OTP expired. Generate a new code for rider handover.' : 'Share this verification code with the rider at pickup.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {!expired && <Button className="min-h-8 px-2.5 py-1 text-xs" onClick={copyCode} aria-label="Copy pickup OTP">
          {copied ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>}
        {onRegenerate && <Button variant={expired ? 'primary' : 'secondary'} className="min-h-8 px-2.5 py-1 text-xs" disabled={regenerating} onClick={onRegenerate}>
          {regenerating ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <RefreshCw size={13} aria-hidden="true" />}
          {expired ? 'Regenerate OTP' : 'Refresh'}
        </Button>}
      </div>
    </div>

    <div className={`mt-3.5 flex flex-wrap items-center justify-between gap-3 ${expired ? 'opacity-50' : ''}`}>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2" aria-label={`Pickup code ${otp.code}`}>
        {digits.map((char, index) => <span key={index}
          className={`grid place-items-center rounded-xl border font-mono font-extrabold tracking-tight text-ink shadow-xs transition-all ${compact
            ? 'size-9 text-base'
            : 'size-10 text-lg sm:size-12 sm:text-xl'} ${expired
            ? 'border-rose-200 bg-surface/60 line-through dark:border-rose-900'
            : 'border-accent/35 bg-surface ring-1 ring-accent/10 dark:bg-canvas'}`}>
          {char}
        </span>)}
      </div>

      <div className="flex items-center gap-1.5 text-xs font-medium text-muted tabular-nums">
        <ShieldCheck size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <span>Valid until {new Date(otp.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
      </div>
    </div>

    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line/80">
      <div
        className={`h-full rounded-full transition-[width,background-color] duration-700 ${expired
          ? 'bg-rose-500'
          : lowTime
            ? 'bg-amber-500'
            : 'bg-emerald-500 dark:bg-emerald-400'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  </div>
}

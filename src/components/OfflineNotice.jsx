import { useEffect, useRef, useState } from 'react'
import { RefreshCw, WifiOff, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from './ui'

export default function OfflineNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)
  const [dismissed, setDismissed] = useState(false)
  const [checking, setChecking] = useState(false)
  const [checkMessage, setCheckMessage] = useState('')
  const dialogRef = useRef(null)
  const wasOffline = useRef(offline)

  useEffect(() => {
    function handleOffline() {
      wasOffline.current = true
      setOffline(true)
      setDismissed(false)
      setCheckMessage('')
    }
    function handleOnline() {
      setOffline(false)
      setDismissed(false)
      setCheckMessage('')
      if (wasOffline.current) {
        wasOffline.current = false
        toast.success('Back online. Internet connection restored.')
      }
    }
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    window.addEventListener('iqqa-offline', handleOffline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('iqqa-offline', handleOffline)
    }
  }, [])

  const showModal = offline && !dismissed
  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (showModal && !el.open) el.showModal()
    else if (!showModal && el.open) el.close()
  }, [showModal])

  async function retryConnection() {
    if (checking) return
    setChecking(true)
    setCheckMessage('')
    await new Promise((resolve) => setTimeout(resolve, 350))
    if (navigator.onLine) {
      wasOffline.current = false
      setOffline(false)
      setDismissed(false)
      toast.success('Back online. Internet connection restored.')
    } else {
      setCheckMessage('Still offline. Please check your Wi-Fi or mobile data.')
      if (dismissed) toast.error('Still offline. Check your internet connection.')
    }
    setChecking(false)
  }

  if (!offline) return null

  return <>
    {showModal && <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby="offline-title"
      aria-describedby="offline-desc"
      onCancel={(event) => { event.preventDefault(); setDismissed(true) }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-line border-t-4 border-t-accent bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-[2px]">
      <div className="enter p-6">
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent ring-1 ring-accent/25">
            <WifiOff size={22} aria-hidden="true" />
          </span>
          <Button variant="ghost" aria-label="Dismiss offline notice" className="min-h-8 p-1.5" onClick={() => setDismissed(true)}>
            <X size={17} />
          </Button>
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center gap-2">
            <h2 id="offline-title" className="text-lg font-bold tracking-tight text-ink">You&apos;re offline</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fceceb] px-2.5 py-0.5 text-[11px] font-semibold text-[#9d3029] dark:bg-[#2e1211] dark:text-[#fca5a5]">
              <span className="size-1.5 rounded-full bg-current" /> No connection
            </span>
          </div>
          <p id="offline-desc" className="text-sm leading-relaxed text-muted">
            Your internet connection is turned off or unavailable. Check your Wi-Fi or mobile data and try again.
          </p>
          {checkMessage && <p role="status" className="alert-error mt-3">{checkMessage}</p>}
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={() => setDismissed(true)}>Dismiss</Button>
          <Button variant="primary" onClick={retryConnection} disabled={checking}>
            <RefreshCw size={15} className={checking ? 'animate-spin' : ''} aria-hidden="true" />
            {checking ? 'Checking…' : 'Check connection'}
          </Button>
        </div>
      </div>
    </dialog>}

    {dismissed && <div role="status" aria-live="polite"
      className="enter fixed inset-x-3 bottom-20 z-50 flex items-center gap-3 rounded-2xl border border-line border-l-4 border-l-accent bg-surface px-4 py-3 text-sm shadow-xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-sm">
      <WifiOff size={17} className="shrink-0 text-accent" aria-hidden="true" />
      <span className="font-medium text-ink">You&apos;re offline. Check your internet connection.</span>
      <Button variant="ghost" className="min-h-8 shrink-0 px-2.5 py-1 text-xs" onClick={retryConnection} disabled={checking}>
        <RefreshCw size={13} className={checking ? 'animate-spin' : ''} aria-hidden="true" /> Retry
      </Button>
    </div>}
  </>
}

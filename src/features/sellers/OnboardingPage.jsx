import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, Ban, Check, CheckCircle2, Clock, FileCheck2, Landmark, LogOut, RefreshCw, ShieldCheck, Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandedLoader, LoadingProgressBar } from '../../components/Skeletons'
import { Badge, Button, Details, PageHeader, PanelHeader } from '../../components/ui'
import { RealtimeBadge, useRealtimeRefresh } from '../../services/realtime'
import { ThemeToggle } from '../../services/ThemeContext'
import { useAuth } from '../auth/AuthContext'
import { ist, read } from '../catalog/api'
import FileList from './FileList'
import OnboardingForm from './OnboardingForm'
import { getSeller, previewFile } from './sellers.service'

export default function OnboardingPage() {
  const { requestSignOut } = useAuth()
  const [record, setRecord] = useState(null)
  const [bank, setBank] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async (signal, silent = false) => {
    if (!silent) {
      setLoading(true)
      setError('')
    }
    try {
      const [seller, bankData] = await Promise.all([
        getSeller(),
        read('bank').catch(() => null),
      ])
      if (!signal?.aborted) {
        setRecord(seller)
        setBank(bankData)
        setError('')
      }
    } catch (failure) {
      if (!signal?.aborted && !silent) setError(failure.message)
    } finally {
      if (!signal?.aborted && !silent) setLoading(false)
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal, false)
    return () => controller.abort()
  }, [load])

  const inactive = record?.approvalStatus === 'APPROVED' && record.operationalStatus === 'INACTIVE'
  const locked = record && (record.status === 'SUSPENDED' || record.status === 'APPROVED' ||
    (record.status === 'PENDING' && record.submittedAt))

  useRealtimeRefresh(['seller', 'bank'], () => {
    load(undefined, true)
  }, { intervalMs: 15000, enabled: Boolean(locked) })
  const statusLabel = record && (inactive ? 'Inactive' : record.status[0] + record.status.slice(1).toLowerCase())
  const statusMessage = record && (inactive
    ? 'Your application is approved. Admin must enable operations.'
    : {
      PENDING: 'Your application is awaiting review.',
      REJECTED: 'Update your details or documents and submit the application again.',
      SUSPENDED: 'Your operational workspace is suspended.',
      APPROVED: 'Your application was approved.',
    }[record.status])
  const statusTone = inactive
    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
    : record?.status === 'APPROVED'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
      : ['REJECTED', 'SUSPENDED'].includes(record?.status)
        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
  const panelAccent = inactive
    ? 'border-t-slate-400 dark:border-t-slate-500'
    : record?.status === 'APPROVED'
      ? 'border-t-emerald-500 dark:border-t-emerald-400'
      : ['REJECTED', 'SUSPENDED'].includes(record?.status)
        ? 'border-t-rose-500 dark:border-t-rose-400'
        : 'border-t-amber-500 dark:border-t-amber-400'

  return <main className="mx-auto max-w-6xl px-3.5 py-5 pb-10 sm:px-7 sm:py-7">
    <PageHeader title="Seller onboarding" description="Set up your shop and submit it for manual review."
      action={<><RealtimeBadge className="hidden sm:inline-flex" /><ThemeToggle /><Button onClick={requestSignOut}><LogOut size={15} aria-hidden="true" /> Log out</Button></>} />
    {loading ? <div className="panel p-6 sm:p-8">
      <BrandedLoader label="Loading your application..." />
    </div> :
      error ? <div className="panel p-4 sm:p-6"><p role="alert" className="alert-error mb-3">{error}</p>
        <Button onClick={() => load()}><RefreshCw size={15} aria-hidden="true" /> Try again</Button></div> :
      <>
        {(locked || record.status === 'REJECTED') && <section className={`panel mb-6 overflow-hidden border-t-4 ${panelAccent}`}>
          <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-line bg-canvas/50 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex items-start gap-4">
              <span className={`relative grid size-12 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ring-current/15 ${statusTone}`}>
                {record.status === 'PENDING' && locked && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-2xl bg-accent/20 [animation-duration:2.2s]" />}
                {record.status === 'APPROVED' ? <CheckCircle2 size={22} aria-hidden="true" />
                  : record.status === 'REJECTED' ? <AlertTriangle size={22} aria-hidden="true" />
                    : record.status === 'SUSPENDED' ? <Ban size={22} aria-hidden="true" />
                      : <Clock size={22} className={locked ? 'relative animate-pulse' : ''} aria-hidden="true" />}
              </span>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge>{statusLabel}</Badge>
                  {record.submittedAt && <span className="text-xs font-medium tabular-nums text-muted">{ist(record.submittedAt)}</span>}
                </div>
                <p className="text-sm font-medium text-ink">{statusMessage}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {record.status === 'APPROVED' && !inactive
                ? <Link className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-page shadow-xs transition-opacity hover:opacity-90" to="/">
                  Open seller dashboard <ArrowRight size={15} aria-hidden="true" />
                </Link>
                : locked && <Button variant="primary" onClick={() => load()}>
                  <RefreshCw size={15} aria-hidden="true" /> Refresh status
                </Button>}
            </div>
            {record.status === 'PENDING' && locked && <LoadingProgressBar className="absolute inset-x-0 bottom-0" />}
          </div>

          {(locked || record.reason) && <div className="space-y-4 p-4 sm:p-6">
            {locked && <ol aria-label="Verification status" className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Submitted', done: true, active: false, icon: Check },
                { label: 'Pending', done: record.status !== 'PENDING', active: record.status === 'PENDING', icon: Clock },
                { label: record.status === 'PENDING' ? 'Approved' : statusLabel, done: record.status === 'APPROVED' && !inactive, active: record.status !== 'PENDING', icon: record.status === 'SUSPENDED' ? Ban : ShieldCheck },
              ].map((item, idx) => {
                const Icon = item.icon
                const waiting = item.active && record.status === 'PENDING'
                return <li key={idx} className={`relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border px-4 py-3 text-sm ${item.active
                  ? 'border-accent/35 bg-accent-soft/45 font-semibold text-ink'
                  : item.done
                    ? 'border-line bg-canvas/60 font-medium text-ink'
                    : 'border-line bg-surface text-muted opacity-70'}`}>
                  <div className="flex items-center gap-3">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-lg ${item.done
                      ? 'bg-accent text-white'
                      : item.active
                        ? 'bg-ink text-page'
                        : 'border border-line bg-canvas text-muted'}`}>
                      <Icon size={14} className={waiting ? 'animate-pulse' : ''} aria-hidden="true" />
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {waiting && <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75 [animation-duration:1.8s]" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
                  </span>}
                  {waiting && <LoadingProgressBar className="absolute inset-x-0 bottom-0" />}
                </li>
              })}
            </ol>}
            {record.reason && <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas/60 p-4 text-sm text-ink">
              <AlertTriangle size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <p className="whitespace-pre-wrap break-words"><strong className="font-semibold">Reason:</strong> {record.reason}</p>
            </div>}
          </div>}
        </section>}

        {locked && record.store && <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
          <section className="panel overflow-hidden">
            <PanelHeader title="Store details" action={<Store size={16} className="text-accent" aria-hidden="true" />} />
            <div className="space-y-4 p-4 sm:p-5">
              <Details entries={[
                ['Store', record.store.name],
                ['Business type', record.store.businessType],
                ['Store contact', [record.store.email, record.store.phone].filter(Boolean).join(' / ')],
                ['Address', [record.store.address?.line1, record.store.address?.line2, record.store.address?.city, record.store.address?.state, record.store.address?.pinCode].filter(Boolean).join(', ')],
                ['PAN', record.pan],
                ['GSTIN', record.gstin || 'None'],
                ...(record.coverage ? [['Delivery radius', `${record.coverage.radiusKm} km`]] : []),
              ]} />
              {bank && <div className="overflow-hidden rounded-xl border border-line bg-canvas/40">
                <p className="flex items-center gap-2 border-b border-line bg-canvas px-4 py-2.5 text-xs font-bold uppercase tracking-[0.06em] text-muted">
                  <Landmark size={14} className="text-accent" aria-hidden="true" /> Bank details
                </p>
                <dl className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-muted">Account holder</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-ink">{bank.holder || bank.accountHolder || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-muted">Bank name</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-ink">{bank.bank || bank.bankName || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-muted">Account number</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{bank.lastFour ? '•••• •••• ' + bank.lastFour : '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-muted">IFSC</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{bank.ifsc || '—'}</dd>
                  </div>
                </dl>
              </div>}
            </div>
          </section>

          <section className="panel overflow-hidden">
            <PanelHeader title="Verification files" action={<FileCheck2 size={16} className="text-accent" aria-hidden="true" />} />
            <div className="p-5">
              <FileList files={record.files ?? []} onPreview={previewFile} />
            </div>
          </section>
        </div>}

        {!locked && <OnboardingForm key={record.revision} record={record} onDone={setRecord} />}
      </>}
  </main>
}

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, PageHeader } from '../../components/ui'
import { ThemeToggle } from '../../services/ThemeContext'
import { useAuth } from '../auth/AuthContext'
import OnboardingForm from './OnboardingForm'
import { getSeller } from './sellers.service'

export default function OnboardingPage() {
  const { signOut } = useAuth()
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async (signal) => {
    setLoading(true)
    setError('')
    try {
      const seller = await getSeller()
      if (!signal?.aborted) setRecord(seller)
    } catch (failure) {
      if (!signal?.aborted) setError(failure.message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const inactive = record?.approvalStatus === 'APPROVED' && record.operationalStatus === 'INACTIVE'
  const locked = record && (record.status === 'SUSPENDED' || record.status === 'APPROVED' ||
    (record.status === 'PENDING' && record.submittedAt))
  return <main className="mx-auto max-w-5xl px-4 py-7 sm:px-7">
    <PageHeader title="Seller onboarding" description="Set up your shop and submit it for manual review."
      action={<><ThemeToggle /><Button onClick={signOut}>Log out</Button></>} />
    {loading ? <div role="status" className="panel flex items-center justify-center gap-2.5 p-10 text-sm text-muted">
      <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading your application...
    </div> :
      error ? <div className="panel p-6"><p role="alert" className="alert-error mb-3">{error}</p>
        <Button onClick={() => load()}>Try again</Button></div> :
      <>
        {(locked || record.status === 'REJECTED') && <section className="panel mb-5 space-y-3 p-6">
          <Badge>{inactive ? 'Inactive' : record.status[0] + record.status.slice(1).toLowerCase()}</Badge>
          <p className="text-sm">{
            inactive ? 'Your application is approved. Admin must enable operations.' : { PENDING: 'Your application is awaiting review.', REJECTED: 'Update your details or documents and submit the application again.',
              SUSPENDED: 'Your operational workspace is suspended.', APPROVED: 'Your application was approved.' }[record.status]
          }</p>
          {record.reason && <p className="whitespace-pre-wrap break-words text-sm"><strong>Reason</strong> {record.reason}</p>}
          {record.status === 'APPROVED' && !inactive
            ? <Link className="subtle-link" to="/">Open seller dashboard</Link>
            : locked && <Button onClick={() => load()}>Refresh status</Button>}
        </section>}
        {!locked && <OnboardingForm key={record.revision} record={record} onDone={setRecord} />}
      </>}
  </main>
}

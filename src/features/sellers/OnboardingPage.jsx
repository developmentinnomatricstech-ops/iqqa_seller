import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, PageHeader } from '../../components/ui'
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
  return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-7">
    <PageHeader title="Seller onboarding" description="Set up your shop and submit it for manual review."
      action={<Button onClick={signOut}>Log out</Button>} />
    {loading ? <p role="status" className="panel p-5 text-sm">Loading your application...</p> :
      error ? <div className="panel p-5"><p role="alert" className="mb-3 text-sm text-red-700">{error}</p>
        <Button onClick={() => load()}>Try again</Button></div> :
      <>
        {(locked || record.status === 'REJECTED') && <section className="panel mb-4 space-y-3 p-5">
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

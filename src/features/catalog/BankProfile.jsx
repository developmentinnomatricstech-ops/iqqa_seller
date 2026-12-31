import { useEffect, useState } from 'react'
import { CreditCard, Hash, Landmark, User } from 'lucide-react'
import { BankSkeleton } from '../../components/Skeletons'
import { Button, Field, Form } from '../../components/ui'
import { ist, read, update } from './api'

export default function BankProfile() {
  const [record, setRecord] = useState(null)
  const [history, setHistory] = useState([])
  const [ready, setReady] = useState(false)
  const [failure, setFailure] = useState('')
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    let active = true
    Promise.all([read('bank'), read('activity')]).then(([bank, events]) => {
      if (active) { setRecord(bank); setHistory(events); setReady(true) }
    }).catch((error) => { if (active) setFailure(error.message) })
    return () => { active = false }
  }, [version])
  return <section className="panel space-y-5 p-6">
    <h2 className="flex items-center gap-2.5 border-b border-line pb-3 text-base font-bold tracking-tight text-ink">
      <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent"><Landmark size={16} aria-hidden="true" /></span>
      Bank account and activity
    </h2>
    {failure && <div className="space-y-3"><p role="alert" className="alert-error">{failure}</p><Button onClick={() => { setFailure(''); setVersion(version + 1) }}>Retry</Button></div>}
    {!ready && !failure && <BankSkeleton label="Loading banking information..." />}
    {ready && <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-ink">
            <Landmark size={17} aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-ink">{record ? 'Account ending in ' + record.lastFour : 'No bank account saved.'}</p>
        </div>
        {!editing && <Button onClick={() => setEditing(true)}>Enter bank details</Button>}
      </div>
      {editing && <div className="rounded-xl border border-line bg-canvas/30 p-4">
        <Form onClose={() => setEditing(false)} onSave={async (fields) => {
          setRecord(await update('bank', Object.fromEntries(fields)))
          setEditing(false); setVersion(version + 1)
        }}>
          <Field icon={User} label="Account holder" name="holder" required maxLength={140} />
          <Field icon={Landmark} label="Bank name" name="bank" required maxLength={120} />
          <Field icon={CreditCard} label="Account number" name="accountNumber" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{8,20}" required />
          <Field icon={Hash} label="IFSC" name="ifsc" required maxLength={11} />
        </Form>
      </div>}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-muted">Recent activity</h3>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">{history.map((event) => <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
          <span className="font-medium capitalize text-ink">{event.event.replaceAll('_', ' ')}</span>
          <span className="text-xs tabular-nums text-muted">{ist(event.createdAt)}</span>
        </li>)}</ul>
      </div>
    </>}
  </section>
}

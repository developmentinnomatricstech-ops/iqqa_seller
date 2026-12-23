import { useEffect, useState } from 'react'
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
  return <section className="panel mt-4 max-w-3xl space-y-4 p-5">
    <h2 className="font-bold">Bank account and activity</h2>
    {failure && <div><p role="alert" className="text-red-700">{failure}</p><Button onClick={() => { setFailure(''); setVersion(version + 1) }}>Retry</Button></div>}
    {!ready && !failure && <p role="status">Loading banking information...</p>}
    {ready && <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">{record ? 'Account ending in ' + record.lastFour : 'No bank account saved.'}</p>
        {!editing && <Button onClick={() => setEditing(true)}>Enter bank details</Button>}
      </div>
      {editing && <Form onClose={() => setEditing(false)} onSave={async (fields) => {
        setRecord(await update('bank', Object.fromEntries(fields)))
        setEditing(false); setVersion(version + 1)
      }}>
        <Field label="Account holder" name="holder" required maxLength={140} />
        <Field label="Bank name" name="bank" required maxLength={120} />
        <Field label="Account number" name="accountNumber" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{8,20}" required />
        <Field label="IFSC" name="ifsc" required maxLength={11} />
      </Form>}
      <h3 className="text-sm font-bold">Recent activity</h3>
      <ul className="divide-y divide-line">{history.map((event) => <li key={event.id} className="py-2 text-sm">
        {event.event.replaceAll('_', ' ')} <span className="text-muted">{ist(event.createdAt)}</span>
      </li>)}</ul>
    </>}
  </section>
}

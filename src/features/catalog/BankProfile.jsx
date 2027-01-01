import { useCallback, useEffect, useState } from 'react'
import { CreditCard, Hash, Landmark, Pencil, Plus, User } from 'lucide-react'
import { BankSkeleton } from '../../components/Skeletons'
import { Badge, Button, Details, Field, Form } from '../../components/ui'
import { emitRealtime, useRealtimeRefresh } from '../../services/realtime'
import { ist, read, update } from './api'

export default function BankProfile({ showActivity = true }) {
  const [record, setRecord] = useState(null)
  const [history, setHistory] = useState([])
  const [ready, setReady] = useState(false)
  const [failure, setFailure] = useState('')
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)

  const loadBank = useCallback((silent = false) => {
    let active = true
    Promise.all([read('bank'), showActivity ? read('activity') : Promise.resolve([])]).then(([bank, events]) => {
      if (active) { setRecord(bank); setHistory(events ?? []); setReady(true); setFailure('') }
    }).catch((error) => { if (active && !silent) setFailure(error.message) })
    return () => { active = false }
  }, [showActivity])

  useEffect(() => loadBank(false), [loadBank, version])
  useRealtimeRefresh(['bank', 'activity'], () => loadBank(true), { intervalMs: 25000, enabled: !editing })

  const holder = record?.holder || record?.accountHolder || ''
  const bankName = record?.bank || record?.bankName || ''
  const ifsc = record?.ifsc || ''
  const accountMask = record?.lastFour ? '•••• •••• ' + record.lastFour : '—'

  return <section className="panel space-y-5 border-t-4 border-t-accent p-4 sm:p-6">
    <h2 className="flex items-center gap-2.5 border-b border-line pb-3 text-base font-bold tracking-tight text-ink">
      <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent"><Landmark size={16} aria-hidden="true" /></span>
      {showActivity ? 'Bank account and activity' : 'Seller bank details'}
    </h2>
    {failure && <div className="space-y-3"><p role="alert" className="alert-error">{failure}</p><Button onClick={() => { setFailure(''); setVersion(version + 1) }}>Retry</Button></div>}
    {!ready && !failure && <BankSkeleton label="Loading banking information..." />}
    {ready && <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
            <Landmark size={17} aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-ink">{record ? 'Account ending in ' + record.lastFour : 'No bank account saved.'}</p>
            {record && <Badge>Active</Badge>}
          </div>
        </div>
        {!editing && <Button variant={record ? 'secondary' : 'primary'} onClick={() => setEditing(true)}>
          {record ? <><Pencil size={14} aria-hidden="true" /> Update bank details</> : <><Plus size={15} aria-hidden="true" /> Enter bank details</>}
        </Button>}
      </div>

      {record && <Details entries={[
        ['Account holder', holder || '—'],
        ['Bank name', bankName || '—'],
        ['Account number', accountMask],
        ['IFSC', ifsc || '—'],
        ...(record.updatedAt ? [['Last updated', ist(record.updatedAt)]] : []),
      ]} />}

      {editing && <div className="rounded-xl border border-line bg-canvas/30 p-4">
        <Form onClose={() => setEditing(false)} success="Bank details saved" onSave={async (fields) => {
          const payload = {
            holder: fields.get('holder').trim(),
            bank: fields.get('bank').trim(),
            accountNumber: fields.get('accountNumber').trim(),
            ifsc: fields.get('ifsc').trim().toUpperCase(),
          }
          setRecord(await update('bank', payload))
          setEditing(false); setVersion(version + 1)
          emitRealtime(['bank', 'activity'])
        }}>
          <Field icon={User} label="Account holder" name="holder" required maxLength={140} defaultValue={holder} />
          <Field icon={Landmark} label="Bank name" name="bank" required maxLength={120} defaultValue={bankName} />
          <Field icon={CreditCard} label="Account number" name="accountNumber" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{8,20}" required />
          <Field icon={Hash} label="IFSC" name="ifsc" required maxLength={11} defaultValue={ifsc} />
        </Form>
      </div>}

      {showActivity && <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-muted">Recent activity</h3>
        {history.length ? <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">{history.map((event) => <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
          <span className="font-medium capitalize text-ink">{event.event.replaceAll('_', ' ')}</span>
          <span className="text-xs tabular-nums text-muted">{ist(event.createdAt)}</span>
        </li>)}</ul> : <p className="rounded-xl border border-line bg-canvas/40 px-4 py-3 text-sm text-muted">No recent banking activity.</p>}
      </div>}
    </>}
  </section>
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { TableSkeleton } from '../../components/Skeletons'
import { Button, PageHeader, PanelHeader, SearchBox, Table, Toolbar } from '../../components/ui'
import { matches } from '../../services/format'
import { useRealtimeRefresh } from '../../services/realtime'
import BankProfile from './BankProfile'
import { ist, read } from './api'

export default function BankDetailsPage() {
  const [activity, setActivity] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [version, setVersion] = useState(0)

  const loadActivity = useCallback((silent = false) => {
    let active = true
    if (!silent) {
      setActivity(null)
      setError('')
    }
    read('activity')
      .then((rows) => { if (active) { setActivity(rows ?? []); setError('') } })
      .catch((failure) => { if (active && !silent) setError(failure.message) })
    return () => { active = false }
  }, [])

  useEffect(() => loadActivity(false), [loadActivity, version])
  useRealtimeRefresh(['bank', 'activity'], () => loadActivity(true), { intervalMs: 20000 })

  const filtered = useMemo(() => (activity ?? []).filter((event) =>
    matches(query, event.event, String(event.event || '').replaceAll('_', ' '), event.createdAt ? ist(event.createdAt) : ''),
  ), [activity, query])

  return <>
    <PageHeader
      title="Bank Details"
      description="View and update your seller bank account details."
      action={<Button onClick={() => setVersion((value) => value + 1)}>
        <RefreshCw size={15} className={activity === null && !error ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
      </Button>}
    />

    <div className="max-w-5xl space-y-6">
      <BankProfile key={version} showActivity={false} />

      <section className="panel overflow-hidden border-t-4 border-t-sky-500 dark:border-t-sky-400">
        <PanelHeader title="Bank & activity history" subtitle="Recorded banking and account updates." />
        <Toolbar>
          <SearchBox value={query} onChange={setQuery} placeholder="Search activity…" />
        </Toolbar>
        {error ? <div className="p-6">
          <p role="alert" className="alert-error mb-3">{error}</p>
          <Button onClick={() => setVersion((value) => value + 1)}>Retry</Button>
        </div> : activity === null ? <TableSkeleton columns={2} rows={5} label="Loading banking activity…" /> : <Table
          rows={filtered}
          resetKey={query}
          empty="No banking activity recorded."
          columns={[
            { key: 'event', label: 'Event', render: (row) => <strong className="font-semibold capitalize text-ink">{String(row.event || '').replaceAll('_', ' ')}</strong> },
            { key: 'createdAt', label: 'Date & time', align: 'right', render: (row) => <span className="tabular-nums text-muted">{row.createdAt ? ist(row.createdAt) : '—'}</span> },
          ]}
        />}
      </section>
    </div>
  </>
}

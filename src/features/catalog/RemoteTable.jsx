import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { TableSkeleton } from '../../components/Skeletons'
import { Button, Filter, SearchBox, Table, Toolbar } from '../../components/ui'
import { useRealtimeRefresh } from '../../services/realtime'
import { list } from './api'

export default function RemoteTable({ path, scope, columns, version = 0, filters = [], extra }) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState('')
  const [attempt, retry] = useState(0)
  const scopeKey = JSON.stringify(scope ?? {})
  const loadRecords = useCallback((silent = false) => {
    const ctrl = new AbortController()
    if (!silent) {
      setResult(null)
      setFailure('')
    }
    const params = { ...JSON.parse(scopeKey), page, query, status: status || undefined }
    list(path, params, ctrl.signal).then((value) => {
      if (!ctrl.signal.aborted) {
        setResult(value)
        setFailure('')
      }
    }).catch((error) => { if (!ctrl.signal.aborted && !silent) setFailure(error.message) })
    return () => ctrl.abort()
  }, [page, path, query, scopeKey, status])

  useEffect(() => loadRecords(false), [loadRecords, attempt, version])
  useRealtimeRefresh([path === 'products' ? 'products' : '*'], () => loadRecords(true), { intervalMs: 20000 })

  return <section className="panel overflow-hidden border-t-4 border-t-accent">
    <Toolbar>
      <form className="flex flex-1 items-center gap-2 [&>label]:min-w-0 [&>label]:flex-1" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(text.trim()) }}>
        <SearchBox value={text} onChange={(value) => setText(value.slice(0, 120))} />
        <Button type="submit" className="shrink-0">Search</Button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {filters.length > 0 && <Filter label="All statuses" value={status} options={filters}
          onChange={(value) => { setStatus(value); setPage(1) }} />}
        {extra}
      </div>
    </Toolbar>
    {failure ? <div className="p-4 sm:p-6">
      <p role="alert" className="alert-error mb-3">{failure}</p>
      <Button onClick={() => retry(attempt + 1)}>Retry</Button>
    </div> :
      result ? <>
        <Table columns={columns} rows={result.data.map((row) => ({ ...row, id: row.id ?? row.storeId + ':' + row.variantId }))} pageSize={Infinity} />
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line bg-canvas/40 px-4 py-3 text-xs text-muted sm:px-5">
          <span className="tabular-nums font-medium">Page {page} · {result.meta.total} records</span>
          <div className="flex items-center gap-2">
            <Button className="min-h-8 px-2.5 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={14} aria-hidden="true" /> Previous</Button>
            <Button className="min-h-8 px-2.5 py-1.5 text-xs" disabled={page * result.meta.pageSize >= result.meta.total}
              onClick={() => setPage(page + 1)}>Next <ChevronRight size={14} aria-hidden="true" /></Button>
          </div>
        </div>
      </> : <TableSkeleton columns={columns.length} rows={6} label="Loading records..." />}
  </section>
}

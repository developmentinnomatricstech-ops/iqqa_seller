import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { Button, Filter, SearchBox, Table, Toolbar } from '../../components/ui'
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
  useEffect(() => {
    const ctrl = new AbortController()
    setResult(null)
    setFailure('')
    const params = { ...JSON.parse(scopeKey), page, query, status: status || undefined }
    list(path, params, ctrl.signal).then((value) => {
      if (!ctrl.signal.aborted) setResult(value)
    }).catch((error) => { if (!ctrl.signal.aborted) setFailure(error.message) })
    return () => ctrl.abort()
  }, [attempt, page, path, query, scopeKey, status, version])

  return <section className="panel overflow-hidden">
    <Toolbar>
      <form className="flex flex-1 flex-wrap items-center gap-2" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(text.trim()) }}>
        <SearchBox value={text} onChange={(value) => setText(value.slice(0, 120))} />
        <Button type="submit">Search</Button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {filters.length > 0 && <Filter label="All statuses" value={status} options={filters}
          onChange={(value) => { setStatus(value); setPage(1) }} />}
        {extra}
      </div>
    </Toolbar>
    {failure ? <div className="p-6">
      <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{failure}</p>
      <Button onClick={() => retry(attempt + 1)}>Retry</Button>
    </div> :
      result ? <>
        <Table columns={columns} rows={result.data.map((row) => ({ ...row, id: row.id ?? row.storeId + ':' + row.variantId }))} pageSize={Infinity} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/40 px-5 py-3 text-xs text-muted">
          <span className="tabular-nums font-medium">Page {page} · {result.meta.total} records</span>
          <div className="flex items-center gap-2">
            <Button className="min-h-8 px-2.5 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={14} aria-hidden="true" /> Previous</Button>
            <Button className="min-h-8 px-2.5 py-1.5 text-xs" disabled={page * result.meta.pageSize >= result.meta.total}
              onClick={() => setPage(page + 1)}>Next <ChevronRight size={14} aria-hidden="true" /></Button>
          </div>
        </div>
      </> : <div role="status" className="flex items-center justify-center gap-2.5 px-6 py-14 text-sm text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading records...
      </div>}
  </section>
}

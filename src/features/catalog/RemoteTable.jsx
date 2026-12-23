import { useEffect, useState } from 'react'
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
      <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(text.trim()) }}>
        <SearchBox value={text} onChange={(value) => setText(value.slice(0, 120))} />
        <Button type="submit">Search</Button>
      </form>
      {filters.length > 0 && <Filter label="All statuses" value={status} options={filters}
        onChange={(value) => { setStatus(value); setPage(1) }} />}
      {extra}
    </Toolbar>
    {failure ? <div className="p-5"><p role="alert" className="mb-2 text-red-700">{failure}</p><Button onClick={() => retry(attempt + 1)}>Retry</Button></div> :
      result ? <>
        <Table columns={columns} rows={result.data.map((row) => ({ ...row, id: row.id ?? row.storeId + ':' + row.variantId }))} pageSize={Infinity} />
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs">
          <span>Page {page} · {result.meta.total} records</span>
          <div className="flex gap-2">
            <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button disabled={page * result.meta.pageSize >= result.meta.total}
              onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </> : <p role="status" className="p-5 text-sm">Loading records...</p>}
  </section>
}

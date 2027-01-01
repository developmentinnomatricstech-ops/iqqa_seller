import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, Clock, Eye, History, Package, RefreshCw, ShoppingBag } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { KpiSkeleton, TableSkeleton } from '../../components/Skeletons'
import { Badge, Button, Details, Dialog, Filter, ImageThumb, PageHeader, SearchBox, Table, Toolbar } from '../../components/ui'
import { matches } from '../../services/format'
import { useRealtimeRefresh } from '../../services/realtime'
import Tabs from '../../components/Tabs'
import { inr, ist, list, read } from '../catalog/api'
import { listOrders } from '../orders/orders.service'

function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : ist(value)
}

function timestampMs(value) {
  if (!value) return 0
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) ? ms : 0
}

function orderStatusLabel(row) {
  return (row.orderStatus === 'DELIVERED' ? 'DELIVERED' : row.status || 'Order').replaceAll('_', ' ')
}

function orderPaymentLabel(row) {
  if (!row.paymentStatus) return '—'
  return row.paymentMethod === 'RAZORPAY' ? 'Prepaid online' : row.paymentStatus === 'COLLECTED' ? 'COD collected' : 'COD pending'
}

function orderTotalPaise(row) {
  return (row.items ?? []).reduce((sum, item) => sum + (item.pricePaise ?? 0) * (item.quantity ?? 0), 0)
}

async function listAllProducts(signal) {
  const first = await list('products', { page: 1 }, signal)
  const items = [...(first.data ?? [])]
  const total = first.meta?.total ?? items.length
  const pageSize = first.meta?.pageSize || items.length || 1
  const pages = Math.ceil(total / pageSize)
  for (let page = 2; page <= pages; page++) {
    const next = await list('products', { page }, signal)
    items.push(...(next.data ?? []))
  }
  return items
}

export default function HistoryPage() {
  const { selectedStore } = useOutletContext()
  return <StoreHistory key={selectedStore?.id ?? ''} store={selectedStore} />
}

function StoreHistory({ store }) {
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [revision, refresh] = useState(0)
  const [state, setState] = useState({ loading: true, orders: [], activity: [], products: [], errors: [] })

  const syncHistory = useCallback((silent = false) => {
    const controller = new AbortController()
    let active = true
    if (!silent) setState((current) => ({ ...current, loading: true, errors: [] }))

    Promise.allSettled([
      listOrders(store?.id),
      read('activity'),
      listAllProducts(controller.signal),
    ]).then(([ordersRes, activityRes, productsRes]) => {
      if (!active || controller.signal.aborted) return
      const errors = []
      const orders = ordersRes.status === 'fulfilled' ? (ordersRes.value ?? []) : (errors.push(ordersRes.reason?.message || 'Could not load order history.'), null)
      const activity = activityRes.status === 'fulfilled' ? (activityRes.value ?? []) : (errors.push(activityRes.reason?.message || 'Could not load activity history.'), null)
      const products = productsRes.status === 'fulfilled' ? (productsRes.value ?? []) : (errors.push(productsRes.reason?.message || 'Could not load product history.'), null)
      setState((prev) => ({
        loading: false,
        orders: orders ?? (silent ? prev.orders : []),
        activity: activity ?? (silent ? prev.activity : []),
        products: products ?? (silent ? prev.products : []),
        errors: silent ? prev.errors : errors,
      }))
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [store?.id])

  useEffect(() => syncHistory(false), [syncHistory, revision])
  useRealtimeRefresh(['orders', 'products', 'activity', 'bank'], () => syncHistory(true), { intervalMs: 18000 })

  const allEntries = useMemo(() => {
    const orderEntries = state.orders.map((row) => {
      const total = orderTotalPaise(row)
      const itemCount = (row.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0)
      const time = row.updatedAt || row.createdAt || null
      return {
        id: `order:${row.id}`,
        kind: 'Order',
        title: row.orderNumber ? `Order #${row.orderNumber}` : `Order ${row.id}`,
        summary: `${row.storeName || store?.store.name || 'Store'} · ${itemCount} item${itemCount === 1 ? '' : 's'} · ${inr(total)}`,
        status: orderStatusLabel(row),
        createdAt: time,
        raw: row,
      }
    })
    const activityEntries = state.activity.map((event) => ({
      id: `activity:${event.id}`,
      kind: 'Activity',
      title: String(event.event || 'Activity').replaceAll('_', ' '),
      summary: 'Seller account & store log',
      status: 'Recorded',
      createdAt: event.createdAt,
      raw: event,
    }))
    const productEntries = state.products.map((product) => ({
      id: `product:${product.id}`,
      kind: 'Product',
      title: product.name || 'Product',
      summary: [product.categoryName, product.reason].filter(Boolean).join(' · ') || 'Catalog record',
      status: product.status || 'PENDING',
      createdAt: product.updatedAt || product.createdAt || null,
      raw: product,
    }))

    return [...orderEntries, ...activityEntries, ...productEntries].sort(
      (a, b) => timestampMs(b.createdAt) - timestampMs(a.createdAt),
    )
  }, [state.orders, state.activity, state.products, store?.store.name])

  const filteredAll = useMemo(() => allEntries.filter((entry) =>
    (!typeFilter || entry.kind === typeFilter) &&
    matches(query, entry.kind, entry.title, entry.summary, entry.status, formatTime(entry.createdAt)),
  ), [allEntries, query, typeFilter])

  const orderStatuses = useMemo(
    () => [...new Set(state.orders.map(orderStatusLabel))],
    [state.orders],
  )

  const filteredOrders = useMemo(() => state.orders.filter((row) =>
    (!statusFilter || orderStatusLabel(row) === statusFilter) &&
    matches(query, row.orderNumber, row.storeName, orderStatusLabel(row), orderPaymentLabel(row),
      ...(row.items ?? []).map((item) => item.name)),
  ), [state.orders, query, statusFilter])

  const filteredActivity = useMemo(() => state.activity.filter((event) =>
    matches(query, event.event, String(event.event || '').replaceAll('_', ' '), formatTime(event.createdAt)),
  ), [state.activity, query])

  const filteredProducts = useMemo(() => state.products.filter((product) =>
    (!statusFilter || product.status === statusFilter) &&
    matches(query, product.name, product.categoryName, product.status, product.reason),
  ), [state.products, query, statusFilter])

  const metrics = [
    { label: 'Total history', value: state.loading ? '—' : allEntries.length, icon: History, tone: 'border-accent/25 bg-accent-soft text-accent', bar: 'border-t-accent' },
    { label: 'Orders', value: state.loading ? '—' : state.orders.length, icon: ShoppingBag, tone: 'border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-400', bar: 'border-t-sky-500 dark:border-t-sky-400' },
    { label: 'Activity events', value: state.loading ? '—' : state.activity.length, icon: Activity, tone: 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-400', bar: 'border-t-amber-500 dark:border-t-amber-400' },
    { label: 'Product records', value: state.loading ? '—' : state.products.length, icon: Package, tone: 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-400', bar: 'border-t-emerald-500 dark:border-t-emerald-400' },
  ]

  function switchTab(next) {
    setTab(next)
    setTypeFilter('')
    setStatusFilter('')
  }

  return <>
    <PageHeader
      title="History"
      description={store?.store.name ? `${store.store.name} · Orders, activity, and catalog history` : 'Orders, activity, and catalog history'}
      action={<Button onClick={() => refresh((value) => value + 1)} disabled={state.loading}>
        <RefreshCw size={15} className={state.loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
      </Button>}
    />

    {state.errors.length > 0 && <div role="alert" className="alert-error mb-5 space-y-1">
      {state.errors.map((message, index) => <p key={index}>{message}</p>)}
    </div>}

    {state.loading ? <KpiSkeleton count={4} /> : <div className="mb-5 grid grid-cols-1 gap-3.5 min-[420px]:grid-cols-2 sm:mb-6 sm:gap-4 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, tone, bar }) => <div key={label} className={`panel flex items-start justify-between gap-3 border-t-3 ${bar} p-4 transition-shadow hover:shadow-md sm:p-5`}>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted sm:text-xs">{label}</p>
          <p className="mt-1.5 truncate text-xl font-bold tracking-tight tabular-nums text-ink sm:mt-2 sm:text-2xl">{value}</p>
        </div>
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl border shadow-2xs sm:size-10 ${tone}`}>
          <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
        </span>
      </div>)}
    </div>}

    <Tabs label="History categories" value={tab} onChange={switchTab} items={[
      ['all', `All history (${allEntries.length})`],
      ['orders', `Orders (${state.orders.length})`],
      ['activity', `Activity (${state.activity.length})`],
      ['products', `Products (${state.products.length})`],
    ]} />

    <section className="panel overflow-hidden border-t-4 border-t-accent">
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search history…" />
        <div className="flex flex-wrap items-center gap-2">
          {tab === 'all' && <Filter label="All types" value={typeFilter} options={['Order', 'Activity', 'Product']} onChange={setTypeFilter} />}
          {tab === 'orders' && <Filter label="All statuses" value={statusFilter} options={orderStatuses} onChange={setStatusFilter} />}
          {tab === 'products' && <Filter label="All statuses" value={statusFilter} options={['PENDING', 'APPROVED', 'REJECTED', 'INACTIVE']} onChange={setStatusFilter} />}
        </div>
      </Toolbar>

      {state.loading ? <TableSkeleton columns={tab === 'activity' ? 2 : tab === 'products' ? 5 : 6} rows={6} label="Loading history…" /> : <>
        {tab === 'all' && <Table
          rows={filteredAll}
          resetKey={`${tab}|${query}|${typeFilter}`}
          empty="No history records found."
          columns={[
            { key: 'kind', label: 'Type', render: (row) => <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              {row.kind === 'Order' ? <ShoppingBag size={14} className="text-sky-600 dark:text-sky-400" aria-hidden="true" />
                : row.kind === 'Activity' ? <Clock size={14} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  : <Package size={14} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />}
              {row.kind}
            </span> },
            { key: 'title', label: 'Record', render: (row) => <strong className="font-semibold capitalize text-ink">{row.title}</strong> },
            { key: 'summary', label: 'Details', render: (row) => <span className="text-muted">{row.summary}</span> },
            { key: 'status', label: 'Status', render: (row) => <Badge>{row.status}</Badge> },
            { key: 'createdAt', label: 'Date', render: (row) => <span className="tabular-nums text-muted">{formatTime(row.createdAt)}</span> },
            { key: 'actions', label: 'Actions', align: 'right', render: (row) => <Button variant="ghost" className="min-h-8 px-2.5 py-1.5 text-xs"
              aria-label={`View ${row.title}`} onClick={() => setSelected(row)}><Eye size={14} aria-hidden="true" /> View</Button> },
          ]}
        />}

        {tab === 'orders' && <Table
          rows={filteredOrders}
          resetKey={`${tab}|${query}|${statusFilter}`}
          empty="No order history for this store."
          columns={[
            { key: 'orderNumber', label: 'Order', render: (row) => <strong className="font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : row.id}</strong> },
            { key: 'items', label: 'Items', render: (row) => <span className="tabular-nums text-muted">{(row.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0)}</span> },
            { key: 'total', label: 'Total', render: (row) => <span className="font-semibold tabular-nums text-ink">{inr(orderTotalPaise(row))}</span> },
            { key: 'payment', label: 'Payment', render: (row) => row.paymentStatus ? <Badge>{orderPaymentLabel(row)}</Badge> : <span className="text-muted">—</span> },
            { key: 'status', label: 'Status', render: (row) => <Badge>{orderStatusLabel(row)}</Badge> },
            { key: 'actions', label: 'Actions', align: 'right', render: (row) => <Button variant="ghost" className="min-h-8 px-2.5 py-1.5 text-xs"
              aria-label={`View ${row.orderNumber ? `Order #${row.orderNumber}` : row.id}`}
              onClick={() => setSelected({ kind: 'Order', title: row.orderNumber ? `Order #${row.orderNumber}` : row.id, raw: row })}>
              <Eye size={14} aria-hidden="true" /> View
            </Button> },
          ]}
        />}

        {tab === 'activity' && <Table
          rows={filteredActivity}
          resetKey={`${tab}|${query}`}
          empty="No activity events recorded."
          columns={[
            { key: 'event', label: 'Event', render: (row) => <strong className="font-semibold capitalize text-ink">{String(row.event || '').replaceAll('_', ' ')}</strong> },
            { key: 'createdAt', label: 'Date & time', align: 'right', render: (row) => <span className="tabular-nums text-muted">{formatTime(row.createdAt)}</span> },
          ]}
        />}

        {tab === 'products' && <Table
          rows={filteredProducts}
          resetKey={`${tab}|${query}|${statusFilter}`}
          empty="No product history records."
          columns={[
            { key: 'name', label: 'Product', render: (row) => <strong className="font-semibold text-ink">{row.name}</strong> },
            { key: 'categoryName', label: 'Category', render: (row) => <span className="text-muted">{row.categoryName || '—'}</span> },
            { key: 'status', label: 'Approval', render: (row) => <Badge>{row.status}</Badge> },
            { key: 'reason', label: 'Review reason', render: (row) => <span className="text-muted">{row.reason || '—'}</span> },
            { key: 'actions', label: 'Actions', align: 'right', render: (row) => <Button variant="ghost" className="min-h-8 px-2.5 py-1.5 text-xs"
              aria-label={`View ${row.name}`}
              onClick={() => setSelected({ kind: 'Product', title: row.name, raw: row })}>
              <Eye size={14} aria-hidden="true" /> View
            </Button> },
          ]}
        />}
      </>}
    </section>

    {selected && <Dialog title={selected.title} onClose={() => setSelected(null)} wide={selected.kind === 'Order'}>
      {selected.kind === 'Order' && <div className="space-y-4">
        <Details entries={[
          ['Store', selected.raw.storeName || store?.store.name],
          ['Order', selected.raw.orderNumber ? `Order #${selected.raw.orderNumber}` : selected.raw.id],
          ['Status', orderStatusLabel(selected.raw)],
          ['Payment', orderPaymentLabel(selected.raw)],
          ['Total', inr(orderTotalPaise(selected.raw))],
          ['Date', formatTime(selected.raw.updatedAt || selected.raw.createdAt)],
        ]} />
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line bg-canvas px-4 py-2.5 text-xs font-bold uppercase tracking-[0.06em] text-muted">Items</div>
          <ul className="divide-y divide-line px-4">
            {(selected.raw.items ?? []).map((item) => <li key={item.variantId} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <ImageThumb src={item.image} alt={item.name} className="size-10 rounded-lg" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{item.name}</p>
                  <p className="text-xs text-muted">{item.label} × {item.quantity}</p>
                </div>
              </div>
              <span className="shrink-0 font-semibold tabular-nums text-ink">{inr((item.pricePaise ?? 0) * (item.quantity ?? 0))}</span>
            </li>)}
          </ul>
        </div>
        {selected.raw.items?.some((item) => item.earnings) && <div className="space-y-1.5 rounded-xl border border-line bg-canvas/50 p-3.5 text-sm">
          <p className="text-xs font-bold uppercase tracking-[0.06em] text-ink">Seller earnings</p>
          {selected.raw.items.filter((item) => item.earnings).map((item) => <p key={item.variantId} className="text-xs tabular-nums text-muted">
            <span className="font-semibold text-ink">{item.name} · {item.label}</span> · Commission ({item.earnings.commissionBps / 100}%): {inr(item.earnings.commissionPaise)}
            {' · Net at placement: ' + inr(item.earnings.sellerNetPaise)}
          </p>)}
          <p className="pt-1 text-xs font-semibold tabular-nums text-accent-text">
            {selected.raw.items.some((item) => item.earnings?.status === 'REFUND_HOLD')
              ? 'Earnings on hold for refund review.'
              : 'Eligible earnings: ' + inr(selected.raw.items.reduce((total, item) => total + (item.earnings?.eligiblePaise ?? 0), 0))}
          </p>
        </div>}
      </div>}

      {selected.kind === 'Activity' && <Details entries={[
        ['Event', String(selected.raw.event || '').replaceAll('_', ' ')],
        ['Date & time', formatTime(selected.raw.createdAt)],
        ['Record ID', selected.raw.id],
      ]} />}

      {selected.kind === 'Product' && <Details entries={[
        ['Product', selected.raw.name],
        ['Category', selected.raw.categoryName || '—'],
        ['Approval status', selected.raw.status],
        ['Review reason', selected.raw.reason || '—'],
        ['Last updated', formatTime(selected.raw.updatedAt || selected.raw.createdAt)],
        ['Record ID', selected.raw.id],
      ]} />}
    </Dialog>}
  </>
}

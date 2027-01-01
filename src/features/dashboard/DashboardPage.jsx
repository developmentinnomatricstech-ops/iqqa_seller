import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, ClipboardCheck, IndianRupee, Inbox, ShoppingBag } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { KpiSkeleton, ListSkeleton, LoadingProgressBar } from '../../components/Skeletons'
import { Badge, PageHeader, PanelHeader } from '../../components/ui'
import { money } from '../../services/format'
import { useRealtimeRefresh } from '../../services/realtime'
import { listOrders } from '../orders/orders.service'

export default function DashboardPage() {
  const { selectedStore } = useOutletContext()
  return <StoreDashboard key={selectedStore?.id ?? ''} store={selectedStore} />
}

function StoreDashboard({ store }) {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const fetchOrders = useCallback(() => {
    let active = true
    listOrders(store?.id).then((rows) => { if (active) { setOrders(rows); setError('') } })
      .catch((failure) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [store?.id])

  useEffect(() => fetchOrders(), [fetchOrders])
  useRealtimeRefresh(['orders', 'stores'], fetchOrders, { intervalMs: 15000 })

  const completed = orders?.filter((row) => row.orderStatus === 'DELIVERED') ?? []
  const pickups = orders?.filter((row) => row.status === 'PACKED') ?? []
  const sales = completed.reduce((total, row) =>
    total + row.items.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0), 0)
  const metrics = [
    { label: 'Recent orders', value: orders?.length, icon: ShoppingBag, highlight: false },
    { label: 'Completed item sales', value: orders && money(sales / 100), icon: IndianRupee, highlight: true },
    { label: 'Pending pickups', value: orders && pickups.length, icon: ClipboardCheck, highlight: false },
    { label: 'Completed orders', value: orders && completed.length, icon: CheckCircle2, highlight: false },
  ]

  const loading = orders === null && !error

  return <>
    <PageHeader title="Dashboard" description={store?.store.name}
      action={<Link className="subtle-link" to="/business"><Badge>{store?.store.isOpen ? 'Open' : 'Closed'}</Badge></Link>} />
    {error && <p role="alert" className="alert-error mb-4">{error}</p>}
    {loading ? <KpiSkeleton count={4} /> : <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, highlight }) => <div key={label} className="panel flex items-start justify-between gap-3 p-5 transition-shadow hover:shadow-md">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight tabular-nums text-ink">{value ?? '—'}</p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl border ${highlight ? 'border-accent bg-accent text-white shadow-xs' : 'border-ink bg-ink text-page shadow-xs'}`}>
          <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
        </span>
      </div>)}
    </div>}
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="panel overflow-hidden">
        {loading && <LoadingProgressBar />}
        <PanelHeader title="Recent orders" action={<Link to="/orders" className="subtle-link">View orders <ArrowRight size={14} aria-hidden="true" /></Link>} />
        {loading ? <ListSkeleton rows={4} /> : <div className="divide-y divide-line">
          {orders?.slice(0, 5).map((row) => <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-canvas/60">
            <span className="text-sm font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span>
            <Badge>{row.status.replaceAll('_', ' ')}</Badge>
          </div>)}
          {orders?.length === 0 && <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted">
            <span className="grid size-10 place-items-center rounded-full border border-line bg-canvas"><Inbox size={18} /></span>
            <span>No orders for this store.</span>
          </div>}
        </div>}
      </section>
      <section className="panel overflow-hidden">
        {loading && <LoadingProgressBar />}
        <PanelHeader title="Pending pickups" action={<Link to="/pickups" className="subtle-link">View pickups <ArrowRight size={14} aria-hidden="true" /></Link>} />
        {loading ? <ListSkeleton rows={4} /> : <div className="divide-y divide-line">
          {pickups.slice(0, 5).map((row) => <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-canvas/60">
            <span className="text-sm font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span>
            <Badge>{row.status.replaceAll('_', ' ')}</Badge>
          </div>)}
          {orders && !pickups.length && <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted">
            <span className="grid size-10 place-items-center rounded-full border border-line bg-canvas"><ClipboardCheck size={18} /></span>
            <span>No pickups waiting.</span>
          </div>}
        </div>}
      </section>
    </div>
  </>
}

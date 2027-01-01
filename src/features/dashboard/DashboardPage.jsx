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
    { label: 'Recent orders', value: orders?.length, icon: ShoppingBag, tone: 'border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-400', bar: 'border-t-sky-500 dark:border-t-sky-400' },
    { label: 'Completed item sales', value: orders && money(sales / 100), icon: IndianRupee, tone: 'border-accent/25 bg-accent-soft text-accent', bar: 'border-t-accent' },
    { label: 'Pending pickups', value: orders && pickups.length, icon: ClipboardCheck, tone: 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-400', bar: 'border-t-amber-500 dark:border-t-amber-400' },
    { label: 'Completed orders', value: orders && completed.length, icon: CheckCircle2, tone: 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-400', bar: 'border-t-emerald-500 dark:border-t-emerald-400' },
  ]

  const loading = orders === null && !error

  return <>
    <PageHeader title="Dashboard" description={store?.store.name}
      action={<Link className="subtle-link" to="/business"><Badge>{store?.store.isOpen ? 'Open' : 'Closed'}</Badge></Link>} />
    {error && <p role="alert" className="alert-error mb-4">{error}</p>}
    {loading ? <KpiSkeleton count={4} /> : <div className="mb-5 grid grid-cols-1 gap-3.5 min-[420px]:grid-cols-2 sm:mb-6 sm:gap-4 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, tone, bar }) => <div key={label} className={`panel flex items-start justify-between gap-3 border-t-3 ${bar} p-4 transition-shadow hover:shadow-md sm:p-5`}>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted sm:text-xs">{label}</p>
          <p className="mt-1.5 truncate text-xl font-bold tracking-tight tabular-nums text-ink sm:mt-2 sm:text-2xl">{value ?? '—'}</p>
        </div>
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl border shadow-2xs sm:size-10 ${tone}`}>
          <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
        </span>
      </div>)}
    </div>}
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="panel overflow-hidden border-t-4 border-t-accent">
        {loading && <LoadingProgressBar />}
        <PanelHeader title="Recent orders" action={<Link to="/orders" className="subtle-link">View orders <ArrowRight size={14} aria-hidden="true" /></Link>} />
        {loading ? <ListSkeleton rows={4} /> : <div className="divide-y divide-line">
          {orders?.slice(0, 5).map((row) => <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-canvas/60">
            <span className="text-sm font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span>
            <Badge>{row.status.replaceAll('_', ' ')}</Badge>
          </div>)}
          {orders?.length === 0 && <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted">
            <span className="grid size-10 place-items-center rounded-full border border-accent/25 bg-accent-soft text-accent"><Inbox size={18} /></span>
            <span>No orders for this store.</span>
          </div>}
        </div>}
      </section>
      <section className="panel overflow-hidden border-t-4 border-t-sky-500 dark:border-t-sky-400">
        {loading && <LoadingProgressBar />}
        <PanelHeader title="Pending pickups" action={<Link to="/pickups" className="subtle-link">View pickups <ArrowRight size={14} aria-hidden="true" /></Link>} />
        {loading ? <ListSkeleton rows={4} /> : <div className="divide-y divide-line">
          {pickups.slice(0, 5).map((row) => <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-canvas/60">
            <span className="text-sm font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span>
            <Badge>{row.status.replaceAll('_', ' ')}</Badge>
          </div>)}
          {orders && !pickups.length && <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted">
            <span className="grid size-10 place-items-center rounded-full border border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-400"><ClipboardCheck size={18} /></span>
            <span>No pickups waiting.</span>
          </div>}
        </div>}
      </section>
    </div>
  </>
}

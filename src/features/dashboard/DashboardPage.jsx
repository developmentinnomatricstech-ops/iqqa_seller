import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, ClipboardCheck, IndianRupee, Inbox, KeyRound, Loader2, Package, RefreshCw, ShoppingBag } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { KpiSkeleton, ListSkeleton, LoadingProgressBar } from '../../components/Skeletons'
import { Badge, Button, PageHeader, PanelHeader } from '../../components/ui'
import { money } from '../../services/format'
import { emitRealtime, useRealtimeRefresh } from '../../services/realtime'
import { inr, list } from '../catalog/api'
import { listOrders, pickupCode, prepareOrder } from '../orders/orders.service'

function orderTotalPaise(row) {
  return (row.items ?? []).reduce((sum, item) => sum + (item.pricePaise ?? 0) * (item.quantity ?? 0), 0)
}

function orderStatusLabel(row) {
  return (row.orderStatus === 'DELIVERED' ? 'DELIVERED' : row.status || 'ORDER').replaceAll('_', ' ')
}

export default function DashboardPage() {
  const { selectedStore } = useOutletContext()
  return <StoreDashboard key={selectedStore?.id ?? ''} store={selectedStore} />
}

function StoreDashboard({ store }) {
  const [state, setState] = useState({
    loading: true,
    refreshing: false,
    orders: [],
    productTotal: null,
    error: '',
  })
  const [busyOrderId, setBusyOrderId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [pickupOtp, setPickupOtp] = useState(null)

  const syncDashboard = useCallback((silent = false) => {
    const controller = new AbortController()
    let active = true
    setState((current) => ({
      ...current,
      loading: !silent && current.loading,
      refreshing: true,
      error: silent ? current.error : '',
    }))

    Promise.allSettled([
      listOrders(store?.id),
      list('products', { page: 1 }, controller.signal),
    ]).then(([ordersRes, productsRes]) => {
      if (!active || controller.signal.aborted) return
      const ordersFailed = ordersRes.status === 'rejected'
      setState((prev) => ({
        loading: false,
        refreshing: false,
        orders: ordersRes.status === 'fulfilled' ? (ordersRes.value ?? []) : prev.orders,
        productTotal: productsRes.status === 'fulfilled'
          ? (productsRes.value?.meta?.total ?? productsRes.value?.data?.length ?? 0)
          : prev.productTotal,
        error: ordersFailed && !silent ? (ordersRes.reason?.message || 'Could not load dashboard data.') : '',
      }))
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [store?.id])

  useEffect(() => syncDashboard(false), [syncDashboard])
  useRealtimeRefresh(['orders', 'products', 'stores'], () => syncDashboard(true), { intervalMs: 15000 })

  const summary = useMemo(() => {
    const orders = state.orders
    const completed = orders.filter((row) => row.orderStatus === 'DELIVERED')
    const pickups = orders.filter((row) => ['PACKED', 'PICKED_UP'].includes(row.status))
    const pendingPickups = orders.filter((row) => row.status === 'PACKED')
    const salesPaise = completed.reduce((total, row) => total + orderTotalPaise(row), 0)
    return { completed, pickups, pendingPickups, salesPaise }
  }, [state.orders])

  async function handleOrderAdvance(row) {
    if (busyOrderId) return
    setBusyOrderId(row.id)
    setActionError('')
    try {
      const nextStatus = row.status === 'NEW' ? 'PREPARING' : 'PACKED'
      const updated = await prepareOrder(row.id, nextStatus)
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((entry) => (entry.id === updated.id ? updated : entry)),
      }))
      emitRealtime(['orders', 'activity'])
    } catch (failure) {
      setActionError(failure.message)
    } finally {
      setBusyOrderId(null)
    }
  }

  async function handleShowPickupCode(row) {
    if (busyOrderId) return
    setBusyOrderId(row.id)
    setActionError('')
    try {
      const generated = await pickupCode(row.id)
      setPickupOtp({ ...generated, id: row.id })
    } catch (failure) {
      setActionError(failure.message)
    } finally {
      setBusyOrderId(null)
    }
  }

  const loading = state.loading
  const metrics = [
    {
      label: 'Recent orders',
      value: loading ? '—' : state.orders.length,
      icon: ShoppingBag,
      tone: 'border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-400',
      bar: 'border-t-sky-500 dark:border-t-sky-400',
    },
    {
      label: 'Completed item sales',
      value: loading ? '—' : money(summary.salesPaise / 100),
      icon: IndianRupee,
      tone: 'border-accent/25 bg-accent-soft text-accent',
      bar: 'border-t-accent',
    },
    {
      label: 'Pending pickups',
      value: loading ? '—' : summary.pendingPickups.length,
      icon: ClipboardCheck,
      tone: 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-400',
      bar: 'border-t-amber-500 dark:border-t-amber-400',
    },
    {
      label: 'Products',
      value: loading ? '—' : (state.productTotal ?? '—'),
      icon: Package,
      tone: 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-400',
      bar: 'border-t-emerald-500 dark:border-t-emerald-400',
    },
  ]

  return <>
    <PageHeader
      title="Dashboard"
      description={store?.store.name}
      action={<Button onClick={() => syncDashboard(false)} disabled={state.refreshing}>
        <RefreshCw size={15} className={state.refreshing ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
      </Button>}
    />

    {(state.error || actionError) && <p role="alert" className="alert-error mb-4">{state.error || actionError}</p>}

    {loading ? <KpiSkeleton count={4} /> : <div className="mb-5 grid grid-cols-1 gap-3.5 min-[420px]:grid-cols-2 sm:mb-6 sm:gap-4 xl:grid-cols-4">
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

    <div className="grid gap-5 lg:grid-cols-2">
      <section className="panel overflow-hidden border-t-4 border-t-accent">
        {state.refreshing && <LoadingProgressBar />}
        <PanelHeader title="Recent orders" action={<Link to="/orders" className="subtle-link">View orders <ArrowRight size={14} aria-hidden="true" /></Link>} />
        {loading ? <ListSkeleton rows={4} /> : <div className="divide-y divide-line">
          {state.orders.slice(0, 6).map((row) => {
            const canAdvance = ['NEW', 'PREPARING'].includes(row.status)
            const totalItems = (row.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0)
            return <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-canvas/60 sm:px-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span>
                  <Badge>{orderStatusLabel(row)}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted tabular-nums">{totalItems} item{totalItems === 1 ? '' : 's'} · {inr(orderTotalPaise(row))}</p>
              </div>
              {canAdvance && <Button variant="primary" className="min-h-8 shrink-0 px-3 py-1.5 text-xs"
                disabled={busyOrderId !== null} onClick={() => handleOrderAdvance(row)}>
                {busyOrderId === row.id && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
                {row.status === 'NEW' ? 'Start preparing' : 'Mark packed'}
              </Button>}
            </div>
          })}
          {!state.orders.length && <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted">
            <span className="grid size-10 place-items-center rounded-full border border-accent/25 bg-accent-soft text-accent"><Inbox size={18} /></span>
            <span>No orders for this store.</span>
          </div>}
        </div>}
      </section>

      <section className="panel overflow-hidden border-t-4 border-t-sky-500 dark:border-t-sky-400">
        {state.refreshing && <LoadingProgressBar />}
        <PanelHeader title="Pending pickups" action={<Link to="/pickups" className="subtle-link">View pickups <ArrowRight size={14} aria-hidden="true" /></Link>} />
        {loading ? <ListSkeleton rows={4} /> : <div className="divide-y divide-line">
          {summary.pickups.slice(0, 6).map((row) => {
            const totalItems = (row.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0)
            const showOtp = pickupOtp?.id === row.id && row.status === 'PACKED'
            return <div key={row.id} className="space-y-2 px-4 py-3.5 transition-colors hover:bg-canvas/60 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-ink">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span>
                    <Badge>{row.status.replaceAll('_', ' ')}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted tabular-nums">{totalItems} item{totalItems === 1 ? '' : 's'} · {inr(orderTotalPaise(row))}</p>
                </div>
                {row.status === 'PACKED' && <Button className="min-h-8 shrink-0 px-2.5 py-1.5 text-xs"
                  disabled={busyOrderId !== null} onClick={() => handleShowPickupCode(row)}>
                  {busyOrderId === row.id ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <KeyRound size={13} className="text-accent" aria-hidden="true" />}
                  {showOtp ? 'Refresh OTP' : 'Pickup code'}
                </Button>}
              </div>
              {showOtp && <p role="status" className="flex items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-semibold tabular-nums text-accent-text">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound size={14} className="text-accent" aria-hidden="true" />
                  Code: <strong className="text-sm tracking-wider text-ink">{pickupOtp.code}</strong>
                </span>
                <span>Expires {new Date(pickupOtp.expiresAt).toLocaleTimeString()}</span>
              </p>}
            </div>
          })}
          {!summary.pickups.length && <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-muted">
            <span className="grid size-10 place-items-center rounded-full border border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-400"><ClipboardCheck size={18} /></span>
            <span>No pickups waiting.</span>
          </div>}
        </div>}
      </section>
    </div>
  </>
}

import { useCallback, useEffect, useState } from 'react'
import { ClipboardCheck, KeyRound, Loader2, RefreshCw, ShoppingBag } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { LoadingProgressBar, OrderListSkeleton } from '../../components/Skeletons'
import { Badge, Button, ImageThumb, PageHeader } from '../../components/ui'
import { emitRealtime, useRealtimeRefresh } from '../../services/realtime'
import { listOrders, pickupCode, prepareOrder } from './orders.service'
import { inr } from '../catalog/api'

export default function OrdersPage({ pickups = false }) {
  const { selectedStore } = useOutletContext()
  return <StoreOrders key={selectedStore?.id ?? ''} storeId={selectedStore?.id} pickups={pickups} />
}

function StoreOrders({ storeId, pickups }) {
  const [orders, setOrders] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [revision, refresh] = useState(0)
  const [code, setCode] = useState(null)

  const syncOrders = useCallback((silent = false) => {
    let active = true
    if (!silent) setLoading(true)
    listOrders(storeId).then((rows) => { if (active) { setOrders(rows); setError('') } })
      .catch((failure) => { if (active && !silent) setError(failure.message) })
      .finally(() => { if (active && !silent) setLoading(false) })
    return () => { active = false }
  }, [storeId])

  useEffect(() => syncOrders(false), [syncOrders, revision])
  useRealtimeRefresh(['orders'], () => syncOrders(true), { intervalMs: 12000 })

  async function act(row) {
    setBusy(row.id)
    setError('')
    try {
      if (pickups) setCode({ ...(await pickupCode(row.id)), id: row.id })
      else {
        const updated = await prepareOrder(row.id, row.status === 'NEW' ? 'PREPARING' : 'PACKED')
        setOrders((rows) => rows.map((entry) => entry.id === updated.id ? updated : entry))
        emitRealtime(['orders', 'activity'])
      }
    } catch (failure) { setError(failure.message) }
    finally { setBusy(null) }
  }

  const rows = pickups ? orders?.filter((row) => ['PACKED', 'PICKED_UP'].includes(row.status)) : orders
  return <>
    <PageHeader title={pickups ? 'Pickup Verification' : 'Orders'} action={<Button disabled={loading} onClick={() => {
      setError(''); setCode(null); refresh((value) => value + 1)
    }}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh</Button>} />
    {loading && rows && <LoadingProgressBar className="mb-4 rounded-full" />}
    {error && <p role="alert" className="alert-error mb-4">{error}</p>}
    {!rows && !error && <OrderListSkeleton count={3} label="Loading orders…" />}
    {rows?.length === 0 && <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center text-sm text-muted">
      <span className="grid size-11 place-items-center rounded-full border border-line bg-canvas text-muted">
        {pickups ? <ClipboardCheck size={20} /> : <ShoppingBag size={20} />}
      </span>
      <span>No orders for this store.</span>
    </div>}
    <div className="grid gap-4">
      {rows?.map((row) => {
        const showAction = pickups ? row.status === 'PACKED' : ['NEW', 'PREPARING'].includes(row.status)
        const showCode = code?.id === row.id && row.status === 'PACKED'
        return <article key={row.id} className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/50 px-5 py-3.5">
            <strong className="text-sm font-bold tracking-tight text-ink">{row.storeName}{row.orderNumber ? ` · Order #${row.orderNumber}` : ''}</strong>
            <div className="flex flex-wrap items-center gap-2">
              {row.paymentStatus && <Badge>{row.paymentMethod === 'RAZORPAY' ? 'Prepaid online' : row.paymentStatus === 'COLLECTED' ? 'COD collected' : 'COD pending'}</Badge>}
              <Badge>{(row.orderStatus === 'DELIVERED' ? 'DELIVERED' : row.status).replaceAll('_', ' ')}</Badge>
            </div>
          </div>
          <ul className="divide-y divide-line px-5">{row.items.map((item) => <li key={item.variantId} className="flex items-center justify-between gap-3 py-3 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <ImageThumb src={item.image} alt={item.name} className="size-11 rounded-xl" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{item.name}</p>
                <p className="text-xs text-muted">{item.label} × {item.quantity}</p>
              </div>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-ink">₹{(item.pricePaise / 100).toFixed(2)}</span>
          </li>)}</ul>
          {!pickups && row.items.some((item) => item.earnings) && <div className="mx-5 mb-4 space-y-1.5 rounded-xl border border-line bg-canvas/50 p-3.5 text-sm">
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-ink">Seller earnings</p>
            {row.items.filter((item) => item.earnings).map((item) => <p key={item.variantId} className="text-xs text-muted tabular-nums">
              <span className="font-semibold text-ink">{item.name} · {item.label}</span> · Commission ({item.earnings.commissionBps / 100}%): {inr(item.earnings.commissionPaise)}
              {' · Net at placement: ' + inr(item.earnings.sellerNetPaise)}
            </p>)}
            <p className="pt-1 text-xs font-semibold tabular-nums text-accent-text">{row.items.some((item) => item.earnings?.status === 'REFUND_HOLD') ? 'Earnings on hold for refund review.'
              : 'Eligible earnings: ' + inr(row.items.reduce((total, item) => total + (item.earnings?.eligiblePaise ?? 0), 0))}</p>
          </div>}
          {(showAction || showCode) && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/30 px-5 py-3.5">
            {showAction && <Button variant="primary" disabled={busy !== null} onClick={() => act(row)}>
              {busy === row.id && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              {pickups ? 'Show pickup code' : row.status === 'NEW' ? 'Start preparing' : 'Mark packed'}
            </Button>}
            {showCode && <p role="status" className="inline-flex items-center gap-2 rounded-xl border border-accent/35 bg-accent-soft px-3.5 py-2 text-sm font-semibold tabular-nums text-accent-text">
              <KeyRound size={15} className="text-accent" aria-hidden="true" />
              Pickup code {code.code} · Expires {new Date(code.expiresAt).toLocaleTimeString()}
            </p>}
          </div>}
        </article>
      })}
    </div>
  </>
}

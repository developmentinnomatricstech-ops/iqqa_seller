import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, ClipboardCheck, KeyRound, Loader2, RefreshCw, ShieldCheck, ShoppingBag } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { LoadingProgressBar, OrderListSkeleton } from '../../components/Skeletons'
import Tabs from '../../components/Tabs'
import { Badge, Button, ImageThumb, PageHeader } from '../../components/ui'
import { emitRealtime, useRealtimeRefresh } from '../../services/realtime'
import { listOrders, pickupCode, prepareOrder } from './orders.service'
import PickupOtpCard from './PickupOtpCard'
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
  const [pickupTab, setPickupTab] = useState('all')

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

  const allPickups = orders?.filter((row) => ['PACKED', 'PICKED_UP'].includes(row.status))
  const awaitingPickups = allPickups?.filter((row) => row.status === 'PACKED' && !['DELIVERED', 'CANCELLED'].includes(row.orderStatus))
  const completedPickups = allPickups?.filter((row) => row.status === 'PICKED_UP' || row.orderStatus === 'DELIVERED')
  const rows = pickups
    ? (pickupTab === 'awaiting' ? awaitingPickups : pickupTab === 'completed' ? completedPickups : allPickups)
    : orders

  return <>
    <PageHeader title={pickups ? 'Pickup Verification' : 'Orders'}
      description={pickups ? 'Generate rider handoff OTP codes and track verified pickups.' : undefined}
      action={<Button disabled={loading} onClick={() => {
        setError(''); setCode(null); refresh((value) => value + 1)
      }}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh</Button>} />
    {pickups && allPickups && <Tabs label="Pickup verification filter" value={pickupTab} onChange={setPickupTab} items={[
      ['all', `All pickups (${allPickups.length})`],
      ['awaiting', `Awaiting pickup (${awaitingPickups.length})`],
      ['completed', `Verified / Delivered (${completedPickups.length})`],
    ]} />}
    {loading && rows && <LoadingProgressBar className="mb-4 rounded-full" />}
    {error && <p role="alert" className="alert-error mb-4">{error}</p>}
    {!rows && !error && <OrderListSkeleton count={3} label="Loading orders…" />}
    {rows?.length === 0 && <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center text-sm text-muted">
      <span className="grid size-11 place-items-center rounded-full border border-accent/25 bg-accent-soft text-accent">
        {pickups ? <ClipboardCheck size={20} /> : <ShoppingBag size={20} />}
      </span>
      <span>{pickups && pickupTab !== 'all' ? 'No pickups in this category.' : 'No orders for this store.'}</span>
    </div>}
    <div className="grid gap-4">
      {rows?.map((row) => {
        const showAction = pickups ? row.status === 'PACKED' : ['NEW', 'PREPARING'].includes(row.status)
        const showCode = code?.id === row.id && row.status === 'PACKED'
        const effectiveStatus = row.orderStatus === 'DELIVERED' ? 'DELIVERED' : row.status
        const cardAccent = effectiveStatus === 'DELIVERED' ? 'border-l-4 border-l-emerald-500 dark:border-l-emerald-400'
          : effectiveStatus === 'CANCELLED' ? 'border-l-4 border-l-rose-500 dark:border-l-rose-400'
            : ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(effectiveStatus) ? 'border-l-4 border-l-accent'
              : effectiveStatus === 'PACKED' ? 'border-l-4 border-l-indigo-500 dark:border-l-indigo-400'
                : effectiveStatus === 'PREPARING' ? 'border-l-4 border-l-amber-500 dark:border-l-amber-400'
                  : 'border-l-4 border-l-sky-500 dark:border-l-sky-400'
        const onRefundHold = row.items.some((item) => item.earnings?.status === 'REFUND_HOLD')
        return <article key={row.id} className={`panel overflow-hidden ${cardAccent}`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-canvas/60 px-4 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
            <strong className="text-sm font-bold tracking-tight text-ink">{row.storeName}{row.orderNumber ? ` · Order #${row.orderNumber}` : ''}</strong>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {row.paymentStatus && <Badge>{row.paymentMethod === 'RAZORPAY' ? 'Prepaid online' : row.paymentStatus === 'COLLECTED' ? 'COD collected' : 'COD pending'}</Badge>}
              <Badge>{(row.orderStatus === 'DELIVERED' ? 'DELIVERED' : row.status).replaceAll('_', ' ')}</Badge>
            </div>
          </div>
          <ul className="divide-y divide-line px-4 sm:px-5">{row.items.map((item) => <li key={item.variantId} className="flex items-center justify-between gap-3 py-3 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <ImageThumb src={item.image} alt={item.name} className="size-11 rounded-xl" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{item.name}</p>
                <p className="text-xs text-muted">{item.label} × {item.quantity}</p>
              </div>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-ink">₹{(item.pricePaise / 100).toFixed(2)}</span>
          </li>)}</ul>
          {!pickups && row.items.some((item) => item.earnings) && <div className={`mx-4 mb-4 space-y-1.5 rounded-xl border p-3 text-sm sm:mx-5 sm:p-3.5 ${onRefundHold
            ? 'border-amber-200/80 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30'
            : 'border-emerald-200/80 bg-emerald-50/55 dark:border-emerald-900/60 dark:bg-emerald-950/25'}`}>
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-ink">Seller earnings</p>
            {row.items.filter((item) => item.earnings).map((item) => <p key={item.variantId} className="text-xs text-muted tabular-nums">
              <span className="font-semibold text-ink">{item.name} · {item.label}</span> · Commission ({item.earnings.commissionBps / 100}%): {inr(item.earnings.commissionPaise)}
              {' · Net at placement: ' + inr(item.earnings.sellerNetPaise)}
            </p>)}
            <p className={`pt-1 text-xs font-semibold tabular-nums ${onRefundHold ? 'text-amber-800 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
              {onRefundHold ? 'Earnings on hold for refund review.'
                : 'Eligible earnings: ' + inr(row.items.reduce((total, item) => total + (item.earnings?.eligiblePaise ?? 0), 0))}
            </p>
          </div>}
          {(showAction || showCode) && <div className="space-y-3 border-t border-line bg-canvas/30 px-4 py-3.5 sm:px-5">
            {showAction && !showCode && <div className="flex flex-wrap items-center justify-between gap-2.5">
              {pickups && <p className="flex items-center gap-2 text-xs font-medium text-muted">
                <ShieldCheck size={15} className="shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                Order is packed and ready for rider verification.
              </p>}
              <Button variant="primary" className="w-full sm:w-auto" disabled={busy !== null} onClick={() => act(row)}>
                {busy === row.id ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : pickups ? <KeyRound size={15} aria-hidden="true" /> : null}
                {pickups ? 'Show pickup OTP' : row.status === 'NEW' ? 'Start preparing' : 'Mark packed'}
              </Button>
            </div>}
            {showCode && <PickupOtpCard
              otp={code}
              orderNumber={row.orderNumber}
              regenerating={busy === row.id}
              onRegenerate={() => act(row)}
            />}
          </div>}
          {pickups && !showAction && (row.status === 'PICKED_UP' || row.orderStatus === 'DELIVERED') && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/35 px-4 py-2.5 text-xs sm:px-5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={14} aria-hidden="true" />
              {row.orderStatus === 'DELIVERED' ? 'OTP verified · Order delivered' : 'OTP verified · Handed over to rider'}
            </span>
            <span className="font-medium text-muted">Verification complete</span>
          </div>}
        </article>
      })}
    </div>
  </>
}

import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Badge, Button, ImageThumb, PageHeader } from '../../components/ui'
import { listOrders, pickupCode, prepareOrder } from './orders.service'
import { inr } from '../catalog/api'

export default function OrdersPage({ pickups = false }) {
  const { selectedStore } = useOutletContext()
  return <StoreOrders key={selectedStore?.id ?? ''} storeId={selectedStore?.id} pickups={pickups} />
}

function StoreOrders({ storeId, pickups }) {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [revision, refresh] = useState(0)
  const [code, setCode] = useState(null)
  useEffect(() => {
    let active = true
    listOrders(storeId).then((rows) => { if (active) setOrders(rows) })
      .catch((failure) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [storeId, revision])

  async function act(row) {
    setBusy(row.id)
    setError('')
    try {
      if (pickups) setCode({ ...(await pickupCode(row.id)), id: row.id })
      else {
        const updated = await prepareOrder(row.id, row.status === 'NEW' ? 'PREPARING' : 'PACKED')
        setOrders((rows) => rows.map((entry) => entry.id === updated.id ? updated : entry))
      }
    } catch (failure) { setError(failure.message) }
    finally { setBusy(null) }
  }

  const rows = pickups ? orders?.filter((row) => ['PACKED', 'PICKED_UP'].includes(row.status)) : orders
  return <>
    <PageHeader title={pickups ? 'Pickup Verification' : 'Orders'} action={<Button onClick={() => {
      setError(''); setCode(null); refresh((value) => value + 1)
    }}>Refresh</Button>} />
    {error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
    {!rows && !error && <p role="status">Loading orders…</p>}
    {rows?.length === 0 && <p>No orders for this store.</p>}
    <div className="grid gap-4">
      {rows?.map((row) => <article key={row.id} className="panel space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong>{row.storeName}{row.orderNumber ? ` · Order #${row.orderNumber}` : ''}</strong>
          <Badge>{(row.orderStatus === 'DELIVERED' ? 'DELIVERED' : row.status).replaceAll('_', ' ')}</Badge>
        </div>
        {row.paymentStatus && <Badge>{row.paymentMethod === 'RAZORPAY' ? 'Prepaid online' : row.paymentStatus === 'COLLECTED' ? 'COD collected' : 'COD pending'}</Badge>}
        <ul className="space-y-1 text-sm">{row.items.map((item) => <li key={item.variantId} className="flex items-center gap-2">
          <ImageThumb src={item.image} alt={item.name} />
          {item.name} · {item.label} × {item.quantity} · ₹{(item.pricePaise / 100).toFixed(2)}
        </li>)}</ul>
        {!pickups && row.items.some((item) => item.earnings) && <div className="space-y-1 rounded-lg border border-line p-3 text-sm">
          <p className="font-semibold">Seller earnings</p>
          {row.items.filter((item) => item.earnings).map((item) => <p key={item.variantId}>
            {item.name} · {item.label} · Commission ({item.earnings.commissionBps / 100}%): {inr(item.earnings.commissionPaise)}
            {' · Net at placement: ' + inr(item.earnings.sellerNetPaise)}
          </p>)}
          <p>{row.items.some((item) => item.earnings?.status === 'REFUND_HOLD') ? 'Earnings on hold for refund review.'
            : 'Eligible earnings: ' + inr(row.items.reduce((total, item) => total + (item.earnings?.eligiblePaise ?? 0), 0))}</p>
        </div>}
        {(pickups ? row.status === 'PACKED' : ['NEW', 'PREPARING'].includes(row.status)) &&
          <Button variant="primary" disabled={busy !== null} onClick={() => act(row)}>
            {pickups ? 'Show pickup code' : row.status === 'NEW' ? 'Start preparing' : 'Mark packed'}
          </Button>}
        {code?.id === row.id && row.status === 'PACKED' && <p role="status" className="font-semibold">
          Pickup code {code.code} · Expires {new Date(code.expiresAt).toLocaleTimeString()}
        </p>}
      </article>)}
    </div>
  </>
}

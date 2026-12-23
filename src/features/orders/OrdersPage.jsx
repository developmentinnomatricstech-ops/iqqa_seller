import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Badge, Button, Details, Dialog, Filter, PageHeader, SearchBox, Table, Toolbar } from '../../components/ui'
import { useData } from '../../services/DataContext'
import { matches, money, timestamp } from '../../services/format'
import { useAuth } from '../auth/AuthContext'
import OrderTable from './OrderTable'
import { advanceOrder, nextSellerStatus, orderStatuses, sellerOrders } from './orders.service'

function OrderDetail({ order, sellerId, close }) {
  const [error, setError] = useState('')
  const next = nextSellerStatus(order.status)
  function advance() {
    try {
      advanceOrder(sellerId, order.id, order.status)
      toast.success(next === 'Preparing' ? 'Order accepted' : 'Order marked ready for pickup')
      setError('')
    } catch (failure) { setError(failure.message) }
  }
  return <Dialog title={`Sub-order #${order.id}`} onClose={close} wide>
    <div className="mb-4"><Badge>{order.status}</Badge></div>
    <Details entries={[
      ['IQQA order', order.orderId], ['Customer', order.customerName], ['Payment method', order.paymentMethod],
      ['Placed', timestamp(order.createdAt)], ['Your order total', money(order.total)],
    ]} />
    <div className="my-5 overflow-hidden rounded-xl border border-line">
      <Table rows={order.items.map((item, index) => ({ ...item, id: index }))} pageSize={Infinity} columns={[
        { key: 'name', label: 'Product', render: (item) => <>{item.name} <span className="text-xs text-muted">· {item.unit}</span></> },
        { key: 'quantity', label: 'Quantity' },
        { key: 'price', label: 'Unit price', render: (item) => money(item.price) },
        { key: 'total', label: 'Line total', render: (item) => money(item.price * item.quantity) },
      ]} />
    </div>
    <h3 className="mb-2 text-sm font-bold">Status history</h3>
    <ol className="space-y-2 border-l border-line pl-3 text-sm">
      {[...order.history].reverse().map(({ status, at }, index) => <li key={index}>{status} <span className="text-xs text-muted">· {timestamp(at)}</span></li>)}
    </ol>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    {(next || order.status === 'Ready for pickup') && <div className="mt-5 flex justify-end border-t border-line pt-4">
      {next ? <Button variant={next === 'Preparing' ? 'success' : 'primary'} onClick={advance}>{next === 'Preparing' ? 'Accept order' : 'Mark ready for pickup'}</Button>
        : <Link className="subtle-link" to={`/pickups?order=${order.id}`}>Go to pickup verification</Link>}
    </div>}
  </Dialog>
}

export default function OrdersPage() {
  const { session } = useAuth()
  const sellerId = session.user.sellerId
  const data = useData()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const orders = sellerOrders(data, sellerId)
  const selected = orders.find((order) => order.id === params.get('order'))
  const rows = orders.filter((order) => (!status || order.status === status) &&
    matches(query, order.id, order.orderId, order.customerName))
  return <>
    <PageHeader title="Orders" description="Review your sub-orders and prepare them for pickup." />
    <section className="panel overflow-hidden">
      <Toolbar><SearchBox value={query} onChange={setQuery} placeholder="Search order ID or customer…" />
        <Filter label="All statuses" value={status} onChange={setStatus} options={orderStatuses} /></Toolbar>
      <OrderTable orders={rows} resetKey={`${query}|${status}`} />
    </section>
    {selected && <OrderDetail key={selected.id} order={selected} sellerId={sellerId} close={() => setParams({})} />}
  </>
}

import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Badge, PageHeader, PanelHeader } from '../../components/ui'
import { money } from '../../services/format'
import { listOrders } from '../orders/orders.service'

export default function DashboardPage() {
  const { selectedStore } = useOutletContext()
  return <StoreDashboard key={selectedStore?.id ?? ''} store={selectedStore} />
}

function StoreDashboard({ store }) {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    listOrders(store?.id).then((rows) => { if (active) setOrders(rows) })
      .catch((failure) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [store?.id])

  const completed = orders?.filter((row) => row.orderStatus === 'DELIVERED') ?? []
  const pickups = orders?.filter((row) => row.status === 'PACKED') ?? []
  const sales = completed.reduce((total, row) =>
    total + row.items.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0), 0)
  const metrics = { 'Recent orders': orders?.length, 'Completed item sales': orders && money(sales / 100),
    'Pending pickups': orders && pickups.length, 'Completed orders': orders && completed.length }

  return <>
    <PageHeader title="Dashboard" description={store?.store.name}
      action={<Link className="subtle-link" to="/business"><Badge>{store?.store.isOpen ? 'Open' : 'Closed'}</Badge></Link>} />
    {error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
    <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {Object.entries(metrics).map(([label, value]) => <div key={label} className="panel p-4">
        <p className="text-sm text-muted">{label}</p>
        <p className="text-xl font-bold">{value ?? '—'}</p>
      </div>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="panel">
        <PanelHeader title="Recent orders" action={<Link to="/orders" className="subtle-link">View orders</Link>} />
        <div className="divide-y divide-line px-5">
          {orders?.slice(0, 5).map((row) => <div key={row.id} className="flex justify-between gap-2 py-3">
            <span>{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</span><Badge>{row.status.replaceAll('_', ' ')}</Badge>
          </div>)}
          {orders?.length === 0 && <p className="py-3 text-sm text-muted">No orders for this store.</p>}
        </div>
      </section>
      <section className="panel">
        <PanelHeader title="Pending pickups" action={<Link to="/pickups" className="subtle-link">View pickups</Link>} />
        <div className="divide-y divide-line px-5">
          {pickups.slice(0, 5).map((row) => <p key={row.id} className="py-3">{row.orderNumber ? `Order #${row.orderNumber}` : 'Order'}</p>)}
          {orders && !pickups.length && <p className="py-3 text-sm text-muted">No pickups waiting.</p>}
        </div>
      </section>
    </div>
  </>
}

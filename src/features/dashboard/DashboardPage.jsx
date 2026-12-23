import { ArrowRight, Banknote, CircleCheck, Clock3, ShoppingBag } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { Badge, PageHeader, PanelHeader } from '../../components/ui'
import { useData } from '../../services/DataContext'
import { money } from '../../services/format'
import { useAuth } from '../auth/AuthContext'
import OrderTable from '../orders/OrderTable'
import { sellerOrders } from '../orders/orders.service'
import { sellerPickups } from '../pickups/pickups.service'

function Metric({ label, value, icon: Icon, accent }) {
  return <div className="panel min-w-0 p-4 sm:p-[18px]">
    <span className={`mb-3 inline-grid size-9 place-items-center rounded-lg ${accent ? 'bg-accent-soft text-[#a74b20]' : 'bg-[#f3f2ef] text-ink'}`}><Icon size={18} strokeWidth={1.8} /></span>
    <p className="text-xs font-semibold text-muted sm:text-[13px]">{label}</p>
    <p className="mt-1 text-xl font-bold tracking-[-0.045em] tabular-nums sm:text-[27px]">{value}</p>
  </div>
}

export default function DashboardPage() {
  const sellerId = useAuth().session.user.sellerId
  const data = useData()
  const orders = sellerOrders(data, sellerId)
  const completed = orders.filter((order) => order.status === 'Completed')
  const pending = orders.filter((order) => !['Completed', 'Cancelled'].includes(order.status))
  const pickups = sellerPickups(data, sellerId).filter((order) => !order.pickupVerifiedAt)
  const { selectedStore, seller } = useOutletContext()
  const business = selectedStore?.store ?? seller.store
  return <>
    <PageHeader title="Dashboard" description={business.name} action={<Link className="subtle-link" to="/business"><Badge>{business.isOpen ? 'Open' : 'Closed'}</Badge></Link>} />
    <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
      <Metric label="Total orders" value={orders.length} icon={ShoppingBag} accent />
      <Metric label="Sales from completed orders" value={money(completed.reduce((sum, order) => sum + order.total, 0))} icon={Banknote} />
      <Metric label="Pending orders" value={pending.length} icon={Clock3} />
      <Metric label="Completed orders" value={completed.length} icon={CircleCheck} />
    </div>
    <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
      <section className="panel min-w-0 overflow-hidden">
        <PanelHeader title="Recent orders" action={<Link to="/orders" className="subtle-link">View orders <ArrowRight size={14} /></Link>} />
        <OrderTable orders={orders.slice(0, 5)} pageSize={Infinity} />
      </section>
      <section className="panel min-w-0">
        <PanelHeader title="Pending pickups" action={<Link to="/pickups" className="subtle-link">View pickups <ArrowRight size={14} /></Link>} />
        <div className="divide-y divide-line border-t border-line px-5">
          {pickups.length ? pickups.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div><Link className="subtle-link" to={`/pickups?order=${order.id}`}>#{order.id}</Link><p className="text-xs text-muted">{order.partner?.name || 'Awaiting partner assignment'}</p></div>
            <Badge>Ready for pickup</Badge>
          </div>) : <p className="py-5 text-sm text-muted">No orders are waiting for pickup.</p>}
        </div>
      </section>
    </div>
  </>
}

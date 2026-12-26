import { Link } from 'react-router-dom'
import { Badge, Table } from '../../components/ui'
import { money, timestamp } from '../../services/format'

export default function OrderTable({ orders, resetKey, pageSize = 8, empty = 'No matching orders.' }) {
  return <Table rows={orders} pageSize={pageSize} resetKey={resetKey} empty={empty} columns={[
    { key: 'id', label: 'Seller sub-order', render: (order) => <Link className="subtle-link" to={`/orders?order=${order.id}`}>{order.orderNumber ? `Order #${order.orderNumber}` : 'Order'}</Link> },
    { key: 'customerName', label: 'Customer' },
    { key: 'createdAt', label: 'Placed', render: (order) => timestamp(order.createdAt) },
    { key: 'total', label: 'Your total', render: (order) => money(order.total) },
    { key: 'status', label: 'Status', render: (order) => <Badge>{order.status}</Badge> },
  ]} />
}

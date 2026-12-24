import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Badge, Button, Checkbox, Dialog, Field, Form, PageHeader } from '../../components/ui'
import { inr, update } from './api'
import RemoteTable from './RemoteTable'

export default function InventoryPage() {
  const { selectedStore } = useOutletContext()
  const [record, setRecord] = useState(null)
  const [version, setVersion] = useState(0)
  return <>
    <PageHeader title="Inventory" description={selectedStore ? 'Stock and pricing at ' + selectedStore.store.name : 'Select a store to manage inventory.'} />
    {selectedStore && <p className="mb-4 text-sm text-muted">
      To list an approved product at this store, add inventory for at least one variant.
    </p>}
    {selectedStore && <RemoteTable key={selectedStore.id} path="inventory" scope={{ storeId: selectedStore.id }} version={version}
      filters={['AVAILABLE','LOW_STOCK','OUT_OF_STOCK']} columns={[
        { key: 'productName', label: 'Product' }, { key: 'label', label: 'Variant' },
        { key: 'quantity', label: 'Stock' }, { key: 'pricePaise', label: 'Price', render: (row) => inr(row.pricePaise) },
        { key: 'mrpPaise', label: 'MRP', render: (row) => inr(row.mrpPaise) },
        { key: 'status', label: 'Status', render: (row) => <Badge>{!row.updatedAt ? 'Inventory not set' : row.available ? row.status : 'Unavailable'}</Badge> },
        { key: 'edit', label: 'Actions', render: (row) => <Button onClick={() => setRecord(row)}>{row.updatedAt ? 'Edit stock and price' : 'Add stock and price'}</Button> },
      ]} />}
    {record && <Dialog title={record.productName + ' · ' + record.storeName} onClose={() => setRecord(null)}>
      <Form onClose={() => setRecord(null)} onSave={async (fields) => {
        await update('inventory', {
          storeId: record.storeId, variantId: record.variantId, quantity: Number(fields.get('quantity')),
          lowStockAt: Number(fields.get('lowStockAt')), pricePaise: Math.round(Number(fields.get('price')) * 100),
          mrpPaise: Math.round(Number(fields.get('mrp')) * 100), available: fields.has('available'),
        })
        setRecord(null); setVersion(version + 1)
      }}>
        <Field name="quantity" label="Quantity" type="number" min="0" required defaultValue={record.quantity} />
        <Field name="lowStockAt" label="Low stock threshold" type="number" min="0" required defaultValue={record.lowStockAt} />
        <Field name="price" label="Selling price (INR)" type="number" step="0.01" min="0.01" required defaultValue={record.pricePaise / 100} />
        <Field name="mrp" label="MRP (INR)" type="number" step="0.01" min="0.01" required defaultValue={record.mrpPaise / 100} />
        <Checkbox name="available" label="Available at this store" defaultChecked={record.available} />
      </Form>
    </Dialog>}
  </>
}

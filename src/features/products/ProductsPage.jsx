import { useState } from 'react'
import { Ban, Pencil, Plus, Trash2 } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { Badge, Button, Dialog, Form, PageHeader } from '../../components/ui'
import { emitRealtime } from '../../services/realtime'
import RemoteTable from '../catalog/RemoteTable'
import ProductEditor, { DietaryMark, getSavedDietaryType } from '../catalog/ProductEditor'
import { change, remove } from '../catalog/api'

export default function ProductsPage() {
  const { stores, selectedStore } = useOutletContext()
  const [editor, setEditor] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [version, setVersion] = useState(0)
  const reload = () => setVersion((value) => value + 1)
  const close = () => { if (!saving) setEditor(null) }

  return <>
    <PageHeader title="Products" description="Manage products and stock across your stores."
      action={<Button variant="primary" onClick={() => setEditor({})}><Plus size={16} aria-hidden="true" /> Add product</Button>} />
    <RemoteTable path="products" version={version} filters={['PENDING','APPROVED','REJECTED','INACTIVE']} columns={[
      { key: 'name', label: 'Product', render: (row) => {
        const dietary = getSavedDietaryType(row)
        return <span className="inline-flex items-center gap-2">
          <DietaryMark type={dietary} />
          <strong className="font-semibold text-ink">{row.name}</strong>
        </span>
      } },
      { key: 'categoryName', label: 'Category', render: (row) => <span className="text-muted">{row.categoryName || '—'}</span> },
      { key: 'status', label: 'Approval', render: (row) => <Badge>{row.status}</Badge> },
      { key: 'reason', label: 'Review reason', render: (row) => <span className="text-muted">{row.reason || '—'}</span> },
      { key: 'actions', label: 'Actions', align: 'right', render: (row) => <div className="flex flex-wrap justify-end gap-1.5">
        <Button className="min-h-8 px-2.5 py-1.5 text-xs" onClick={() => setEditor(row)}><Pencil size={13} aria-hidden="true" /> Edit</Button>
        {row.status !== 'INACTIVE' && <Button variant="warning" className="min-h-8 px-2.5 py-1.5 text-xs" onClick={() => setConfirmation({ row, deleting: false })}><Ban size={13} aria-hidden="true" /> Deactivate</Button>}
        <Button variant="danger" className="min-h-8 px-2.5 py-1.5 text-xs" onClick={() => setConfirmation({ row, deleting: true })}><Trash2 size={13} aria-hidden="true" /> Delete</Button>
      </div> },
    ]} />
    {editor && <Dialog title={editor.id ? 'Edit product' : 'Add product'} onClose={close} wide>
      <ProductEditor record={editor.id ? editor : null} stores={stores} selectedStore={selectedStore}
        onClose={close} onSaving={setSaving} onSave={() => { setEditor(null); reload(); emitRealtime(['products', 'activity']) }} />
    </Dialog>}
    {confirmation && <Dialog title={confirmation.deleting ? 'Delete product' : 'Deactivate product'} onClose={() => setConfirmation(null)}>
      <Form submitVariant={confirmation.deleting ? 'danger' : 'warning'} label={confirmation.deleting ? 'Delete product' : 'Deactivate'} success={confirmation.deleting ? 'Product deleted' : 'Product deactivated'}
        onClose={() => setConfirmation(null)} onSave={async () => {
        const path = 'products/' + confirmation.row.id
        await (confirmation.deleting ? remove(path) : change(path + '/deactivate', {}))
        setConfirmation(null); reload(); emitRealtime(['products', 'activity'])
      }}><p className="text-sm sm:col-span-2">{confirmation.deleting
        ? `Delete ${confirmation.row.name} from both panels and the customer catalog? Historical records are retained.`
        : `${confirmation.row.name} will be removed from the customer catalog.`}</p></Form>
    </Dialog>}
  </>
}

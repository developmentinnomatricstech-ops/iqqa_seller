import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Badge, Button, Dialog, Form, PageHeader } from '../../components/ui'
import RemoteTable from '../catalog/RemoteTable'
import ProductEditor from '../catalog/ProductEditor'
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
      action={<Button variant="primary" onClick={() => setEditor({})}>Add product</Button>} />
    <RemoteTable path="products" version={version} filters={['PENDING','APPROVED','REJECTED','INACTIVE']} columns={[
      { key: 'name', label: 'Product', render: (row) => <strong>{row.name}</strong> },
      { key: 'categoryName', label: 'Category' },
      { key: 'status', label: 'Approval', render: (row) => <Badge>{row.status}</Badge> },
      { key: 'reason', label: 'Review reason' },
      { key: 'actions', label: 'Actions', render: (row) => <div className="flex flex-wrap gap-1">
        <Button onClick={() => setEditor(row)}>Edit</Button>
        {row.status !== 'INACTIVE' && <Button variant="danger" onClick={() => setConfirmation({ row, deleting: false })}>Deactivate</Button>}
        <Button variant="danger" onClick={() => setConfirmation({ row, deleting: true })}>Delete</Button>
      </div> },
    ]} />
    {editor && <Dialog title={editor.id ? 'Edit product' : 'Add product'} onClose={close} wide>
      <ProductEditor record={editor.id ? editor : null} stores={stores} selectedStore={selectedStore}
        onClose={close} onSaving={setSaving} onSave={() => { setEditor(null); reload() }} />
    </Dialog>}
    {confirmation && <Dialog title={confirmation.deleting ? 'Delete product' : 'Deactivate product'} onClose={() => setConfirmation(null)}>
      <Form submitVariant="danger" label={confirmation.deleting ? 'Delete product' : 'Deactivate'} success={confirmation.deleting ? 'Product deleted' : 'Product deactivated'}
        onClose={() => setConfirmation(null)} onSave={async () => {
        const path = 'products/' + confirmation.row.id
        await (confirmation.deleting ? remove(path) : change(path + '/deactivate', {}))
        setConfirmation(null); reload()
      }}><p className="text-sm sm:col-span-2">{confirmation.deleting
        ? `Delete ${confirmation.row.name} from both panels and the customer catalog? Historical records are retained.`
        : `${confirmation.row.name} will be removed from the customer catalog.`}</p></Form>
    </Dialog>}
  </>
}

import { useState } from 'react'
import { Badge, Button, Dialog, Form, PageHeader } from '../../components/ui'
import RemoteTable from '../catalog/RemoteTable'
import ProductEditor from '../catalog/ProductEditor'
import ImageUpload from '../catalog/ImageUpload'
import { change, image, inr, remove } from '../catalog/api'

export default function ProductsPage() {
  const [editor, setEditor] = useState(null)
  const [media, setMedia] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [version, setVersion] = useState(0)
  const reload = () => setVersion((value) => value + 1)
  const close = () => setEditor(null)

  return <>
    <PageHeader title="Products" description="Manage your catalog, variants and approval status."
      action={<Button variant="primary" onClick={() => setEditor({})}>Add product</Button>} />
    <RemoteTable path="products" version={version} filters={['PENDING','APPROVED','REJECTED','INACTIVE']} columns={[
      { key: 'name', label: 'Product', render: (row) => <strong>{row.name}</strong> },
      { key: 'categoryName', label: 'Category' },
      { key: 'status', label: 'Approval', render: (row) => <Badge>{row.status}</Badge> },
      { key: 'price', label: 'Default price', render: (row) => row.variants[0] ? inr(row.variants[0].pricePaise) : '—' },
      { key: 'reason', label: 'Review reason' },
      { key: 'actions', label: 'Actions', render: (row) => <div className="flex flex-wrap gap-1">
        <Button onClick={() => setEditor(row)}>Edit</Button><Button onClick={() => setMedia(row)}>Images</Button>
        {row.status !== 'INACTIVE' && <Button variant="danger" onClick={() => setConfirmation({ row, deleting: false })}>Deactivate</Button>}
        <Button variant="danger" onClick={() => setConfirmation({ row, deleting: true })}>Delete</Button>
      </div> },
    ]} />
    {editor && <Dialog title={editor.id ? 'Edit product' : 'Add product'} onClose={close} wide>
      <ProductEditor record={editor.id ? editor : null} onClose={close} onSave={() => { close(); reload() }} />
    </Dialog>}
    {media && <Dialog title={'Images · ' + media.name} onClose={() => setMedia(null)} wide>
      <ImageUpload images={media.images} onUpload={async (file) => {
        const added = await image('POST', 'products/' + media.id + '/images', file)
        setMedia((current) => current && ({ ...current, images: [...current.images, added] }))
        reload()
      }} onRemove={async (item) => {
        await remove('products/' + media.id + '/images/' + encodeURIComponent(item.id))
        setMedia((current) => current && ({ ...current, images: current.images.filter((entry) => entry.id !== item.id) }))
        reload()
      }} />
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

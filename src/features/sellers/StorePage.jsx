import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { Button, Dialog, PageHeader } from '../../components/ui'
import { emitRealtime } from '../../services/realtime'
import { create, update } from '../catalog/api'
import StoreEditor from '../catalog/StoreEditor'

export default function StorePage({ tab }) {
  const { selectedStore, refreshStores, selectStore, seller } = useOutletContext()
  const [adding, setAdding] = useState(false)
  return <>
    <PageHeader title={tab === 'coverage' ? 'Delivery Coverage' : 'Business Profile'}
      description={selectedStore?.store.name || 'Manage stock, location and hours for each store.'}
      action={<Button variant="primary" onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true" /> Add store</Button>} />
    {selectedStore && <section className="panel max-w-5xl border-t-4 border-t-accent p-4 sm:p-7">
      <StoreEditor key={selectedStore.id} record={selectedStore} mode={tab === 'coverage' ? 'coverage' : 'profile'}
        onSave={async (data) => {
          const saved = await update('stores/' + selectedStore.id, data)
          await refreshStores()
          emitRealtime(['stores', 'activity'])
          return saved
        }} />
    </section>}
    {adding && <Dialog title="Add store" onClose={() => setAdding(false)} wide>
      <StoreEditor account={seller} onClose={() => setAdding(false)} onSave={async (data) => {
        const added = await create('stores', data)
        await refreshStores()
        selectStore(added.id)
        emitRealtime(['stores', 'activity'])
        setAdding(false)
      }} />
    </Dialog>}
  </>
}

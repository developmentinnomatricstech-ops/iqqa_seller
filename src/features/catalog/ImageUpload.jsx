import { useState } from 'react'
import { Button } from '../../components/ui'

export default function ImageUpload({ images, onUpload, onRemove }) {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  async function perform(action) {
    setBusy(true)
    setFailure('')
    try { await action() }
    catch (error) { setFailure(error.message) }
    finally { setBusy(false) }
  }
  return <div className="space-y-2">
    <label className="block text-sm font-semibold">Upload catalog image
      <input className="control mt-1" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
        onChange={(event) => {
          const file = event.target.files[0]
          event.target.value = ''
          if (!file) return
          if (file.size > 4 * 1024 * 1024) return setFailure('Image must be 4 MiB or smaller.')
          perform(() => onUpload(file))
        }} />
    </label>
    {busy && <p role="status" className="text-sm">Updating images...</p>}
    {failure && <p role="alert" className="text-sm text-red-700">{failure}</p>}
    <div className="flex flex-wrap gap-2">
      {images.map((item) => <div key={item.id} className="flex flex-col gap-1">
        <img className="size-24 rounded-lg border border-line object-cover" src={item.url} alt="Catalog image" loading="lazy" />
        <Button variant="danger" disabled={busy} onClick={() => perform(() => onRemove(item))}>Remove</Button>
      </div>)}
    </div>
  </div>
}

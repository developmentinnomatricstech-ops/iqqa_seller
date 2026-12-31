import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { LoadingProgressBar } from '../../components/Skeletons'
import { Button } from '../../components/ui'

export const fileNames = {
  LOGO: 'Store logo', STORE_PHOTO: 'Store photograph', GST_CERTIFICATE: 'GST certificate',
  PAN_CARD: 'PAN card', MASKED_AADHAAR: 'Masked Aadhaar', ALTERNATIVE_ID: 'Alternative identity document',
}
export const isStoreImage = (type) => type === 'LOGO' || type === 'STORE_PHOTO'

export default function FileList({ files, onPreview, onUpload, required = [], onBusy = () => {} }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [preview, setPreview] = useState(null)

  async function handle(purpose, operation) {
    setBusy(purpose)
    onBusy(true)
    setError('')
    try { await operation() }
    catch (failure) { setError(failure.message) }
    finally { setBusy(''); onBusy(false) }
  }
  const types = onUpload ? Object.keys(fileNames) : files.map(({ purpose }) => purpose)
  if (!types.length) return <p className="text-sm text-muted">No files uploaded.</p>

  return <div className="space-y-3">
    {types.map((purpose) => {
      const file = files.find((item) => item.purpose === purpose)
      return <div key={purpose} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas/40 p-3.5 transition-colors hover:bg-canvas/70">
        <div className="text-sm font-semibold text-ink">{fileNames[purpose]}
          {required.includes(purpose) && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-text">Required</span>}
          <p className="mt-0.5 text-xs font-normal text-muted">{file ? Math.ceil(file.size_bytes / 1024) + ' KB uploaded' : 'Awaiting file'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onUpload && <input aria-label={'Upload ' + fileNames[purpose]} type="file" className="max-w-52 text-xs text-muted file:mr-2.5 file:rounded-lg file:border file:border-line file:bg-surface file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-canvas" disabled={!!busy}
            accept={isStoreImage(purpose) ? 'image/jpeg,image/png' : 'image/jpeg,image/png,application/pdf'}
            onChange={(event) => {
              const selected = event.target.files[0]
              event.target.value = ''
              if (!selected) return
              if (selected.size > 5 * 1024 * 1024) return setError('Choose a file up to 5 MB.')
              setPreview(null)
              handle(purpose, () => onUpload(purpose, selected))
            }} />}
          {file && <Button className="min-h-8 px-3 py-1.5 text-xs" disabled={!!busy} onClick={() => handle(purpose, async () => {
            const signed = await onPreview(purpose)
            setPreview({ ...signed, type: file.media_type, name: fileNames[purpose] })
          })}>Preview</Button>}
        </div>
      </div>
    })}
    {busy && <div role="status" className="space-y-2 rounded-xl border border-line bg-canvas/50 p-3">
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <Loader2 size={15} className="animate-spin text-accent" aria-hidden="true" />
        Working on {fileNames[busy]}...
      </p>
      <LoadingProgressBar className="rounded-full" />
    </div>}
    {error && <p role="alert" className="alert-error">{error}</p>}
    {preview && <div className="rounded-xl border border-line bg-canvas/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a className="subtle-link" href={preview.url} target="_blank" rel="noopener noreferrer">Open {preview.name}</a>
        <Button className="min-h-8 px-3 py-1.5 text-xs" onClick={() => setPreview(null)}>Close preview</Button>
      </div>
      <p className="mt-1 text-xs text-muted">This private link expires {preview.expiresIn} seconds after opening the preview.</p>
      {preview.type.startsWith('image/') && <img className="mt-3 max-h-72 max-w-full rounded-lg border border-line" src={preview.url} alt={preview.name} referrerPolicy="no-referrer" />}
    </div>}
  </div>
}

import { useState } from 'react'
import { Camera, CheckCircle2, Eye, FileText, IdCard, Image, Loader2, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { LoadingProgressBar } from '../../components/Skeletons'
import { Button } from '../../components/ui'

export const fileNames = {
  LOGO: 'Store logo', STORE_PHOTO: 'Store photo', GST_CERTIFICATE: 'GST certificate',
  PAN_CARD: 'PAN card', MASKED_AADHAAR: 'Aadhaar photo', ALTERNATIVE_ID: 'Alternative identity document',
}
const fileIcons = {
  LOGO: Image, STORE_PHOTO: Camera, GST_CERTIFICATE: FileText,
  PAN_CARD: IdCard, MASKED_AADHAAR: ShieldCheck, ALTERNATIVE_ID: FileText,
}
export const isStoreImage = (type) => type === 'LOGO' || type === 'STORE_PHOTO'

export default function FileList({ files, onPreview, onUpload, onDelete, required = [], onBusy = () => { } }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [preview, setPreview] = useState(null)

  async function handle(purpose, action, operation) {
    setBusy({ purpose, action })
    onBusy(true)
    setError('')
    try { await operation() }
    catch (failure) { setError(failure.message) }
    finally { setBusy(null); onBusy(false) }
  }
  const types = (onUpload ? Object.keys(fileNames) : files.map(({ purpose }) => purpose)).filter((purpose) => purpose !== 'LOGO')
  if (!types.length) return <p className="text-sm text-muted">No files uploaded.</p>

  return <div className="space-y-3">
    {types.map((purpose) => {
      const file = files.find((item) => item.purpose === purpose)
      const Icon = fileIcons[purpose] || FileText
      const isUploading = busy?.purpose === purpose && busy.action === 'upload'
      const isDeleting = busy?.purpose === purpose && busy.action === 'delete'
      return <div key={purpose} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition-all ${file
        ? 'border-accent/30 bg-accent-soft/25 hover:bg-accent-soft/40'
        : 'border-line bg-canvas/40 hover:border-ink/20 hover:bg-canvas/70'}`}>
        <div className="flex items-center gap-3.5">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl border transition-colors ${file
            ? 'border-accent/30 bg-accent-soft text-accent'
            : 'border-line bg-surface text-muted'}`}>
            {file ? <CheckCircle2 size={17} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}
          </span>
          <div className="text-sm font-semibold text-ink">{fileNames[purpose]}
            {(required.includes(purpose) || (purpose === 'MASKED_AADHAAR' && required.includes('IDENTITY'))) && <span className="ml-2 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-text">Required</span>}
            <p className="mt-0.5 text-xs font-medium text-muted tabular-nums">{file ? Math.ceil(file.size_bytes / 1024) + ' KB uploaded' : 'Awaiting file'}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onUpload && <label className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-all focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${file
            ? 'border-line bg-surface text-ink hover:border-ink/30 hover:bg-canvas'
            : 'border-ink/15 bg-surface text-ink hover:border-accent/50 hover:bg-accent-soft/40'} ${busy ? 'pointer-events-none opacity-45' : ''}`}>
            {isUploading ? <Loader2 size={14} className="animate-spin text-accent" aria-hidden="true" /> : <Upload size={14} className="text-accent" aria-hidden="true" />}
            <span>{isUploading ? 'Uploading…' : file ? 'Replace' : 'Choose file'}</span>
            <input aria-label={'Upload ' + fileNames[purpose]} type="file" className="sr-only" disabled={!!busy}
              accept={isStoreImage(purpose) ? 'image/jpeg,image/png' : 'image/jpeg,image/png,application/pdf'}
              onChange={(event) => {
                const selected = event.target.files[0]
                event.target.value = ''
                if (!selected) return
                if (selected.size > 5 * 1024 * 1024) return setError('Choose a file up to 5 MB.')
                setPreview(null)
                handle(purpose, 'upload', () => onUpload(purpose, selected))
              }} />
          </label>}
          {file && <Button className="min-h-9 px-3.5 py-1.5 text-xs" disabled={!!busy} onClick={() => handle(purpose, 'preview', async () => {
            const signed = await onPreview(purpose)
            setPreview({ ...signed, type: file.media_type, name: fileNames[purpose] })
          })}><Eye size={14} aria-hidden="true" /> Preview</Button>}
          {file && onDelete && <Button variant="danger" className="min-h-9 px-3.5 py-1.5 text-xs" disabled={!!busy}
            aria-label={'Delete ' + fileNames[purpose]}
            onClick={() => {
              if (preview?.name === fileNames[purpose]) setPreview(null)
              handle(purpose, 'delete', () => onDelete(purpose))
            }}>
            {isDeleting ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Trash2 size={14} aria-hidden="true" />}
            {isDeleting ? 'Deleting…' : 'Delete'}
          </Button>}
        </div>
      </div>
    })}
    {busy && <div role="status" className="space-y-2 rounded-xl border border-line bg-canvas/50 p-3">
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <Loader2 size={15} className="animate-spin text-accent" aria-hidden="true" />
        Working on {fileNames[busy.purpose]}...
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

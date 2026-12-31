import { useState } from 'react'
import { Loader2, Upload, X } from 'lucide-react'
import { Button, ImageThumb } from './ui'

export default function ImageUploader({ images, onChange, multiple = false, label = 'Image' }) {
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  async function upload(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
    if (!files.length) return
    setError('')
    if (files.some((file) => !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 400_000)) {
      setError('Choose PNG, JPEG, WebP or GIF images under 400 KB each.')
      return
    }
    if (multiple && images.length + files.length > 6) {
      setError('A product can have up to six images.')
      return
    }
    setReading(true)
    try {
      const uploads = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })))
      onChange(multiple ? [...images, ...uploads] : uploads.slice(0, 1))
    } catch {
      setError('The image could not be read.')
    } finally { setReading(false) }
  }
  return <div className="sm:col-span-2">
    <span className="field-label">{label}</span>
    <div className="flex flex-wrap items-center gap-2">
      {images.map((image, index) => <div key={`${index}-${image.slice(-18)}`} className="relative">
        <ImageThumb src={image} className="size-16 rounded-xl" />
        <Button variant="danger" aria-label={`Remove image ${index + 1}`} className="absolute -right-1.5 -top-1.5 min-h-0 rounded-full p-1"
          onClick={() => onChange(images.filter((_, item) => item !== index))}><X size={12} /></Button>
      </div>)}
      <label className="relative flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line bg-canvas/50 px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-muted/50 hover:bg-canvas focus-within:ring-2 focus-within:ring-accent">
        {reading ? <Loader2 size={16} className="animate-spin text-accent" aria-hidden="true" /> : <Upload size={16} className="text-muted" aria-hidden="true" />}
        {reading ? 'Reading image…' : 'Upload image'}
        <input className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label={`Upload ${label.toLowerCase()}`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple={multiple} onChange={upload} disabled={reading} />
      </label>
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{error}</p>}
  </div>
}

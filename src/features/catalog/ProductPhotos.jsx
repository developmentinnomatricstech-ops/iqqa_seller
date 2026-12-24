import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from 'lucide-react'
import { Badge, Button, Field, ImageThumb } from '../../components/ui'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const accept = imageTypes.join(',')
const maxBytes = 4 * 1024 * 1024

function ImageFilePicker({ label, multiple = false, onChange }) {
  return <Field label={label}>
    <span className="control relative flex items-center gap-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
      <ImagePlus size={16} className="shrink-0" aria-hidden="true" />
      <span>{multiple ? 'Choose images' : 'Choose image'}</span>
      <input className="absolute inset-0 size-full cursor-pointer opacity-0" type="file"
        aria-label={label} accept={accept} multiple={multiple} onChange={onChange} />
    </span>
  </Field>
}

function PhotoPreview({ photo, index }) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!photo.file) return
    const url = URL.createObjectURL(photo.file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo.file])
  return <ImageThumb src={photo.url || preview} alt={`Product image ${index + 1}`} className="aspect-square w-full" />
}

export default function ProductPhotos({ photos, onChange }) {
  const [error, setError] = useState('')

  function choose(event, index) {
    const files = [...event.target.files]
    event.target.value = ''
    if (!files.length) return
    setError('')
    if (index == null && photos.length + files.length > 6) return setError('Choose up to six product images.')
    if (files.some((file) => !imageTypes.includes(file.type) || file.size > maxBytes || !file.size)) {
      return setError('Choose JPEG, PNG or WebP images up to 4 MiB each.')
    }
    const selected = files.map((file) => ({ key: crypto.randomUUID(), file }))
    onChange(index == null ? [...photos, ...selected] : photos.map((photo, i) => i === index ? selected[0] : photo))
  }

  function move(from, to) {
    const next = photos.slice()
    const [photo] = next.splice(from, 1)
    next.splice(to, 0, photo)
    onChange(next)
  }

  return <section className="space-y-3 sm:col-span-2">
    <h3 className="font-bold">Images</h3>
    {photos.length > 0 && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((photo, index) => <div key={photo.key} className="min-w-0 space-y-2 rounded-xl border border-line p-2">
        <PhotoPreview photo={photo} index={index} />
        <div className="flex flex-wrap items-center gap-1">
          {index === 0 ? <Badge>Primary</Badge> : <Button className="px-2" title="Set as primary" aria-label={`Set image ${index + 1} as primary`} onClick={() => move(index, 0)}><Star size={15} /></Button>}
          <Button className="px-2" disabled={index === 0} aria-label={`Move image ${index + 1} left`} onClick={() => move(index, index - 1)}><ArrowLeft size={15} /></Button>
          <Button className="px-2" disabled={index === photos.length - 1} aria-label={`Move image ${index + 1} right`} onClick={() => move(index, index + 1)}><ArrowRight size={15} /></Button>
          <Button variant="danger" className="px-2" title="Remove image" aria-label={`Remove image ${index + 1}`} onClick={() => {
            setError('')
            onChange(photos.filter((item) => item.key !== photo.key))
          }}><Trash2 size={15} /></Button>
        </div>
        <ImageFilePicker label={`Replace image ${index + 1}`} onChange={(event) => choose(event, index)} />
      </div>)}
    </div>}
    {photos.length < 6 && <ImageFilePicker label="Add images" multiple onChange={choose} />}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </section>
}

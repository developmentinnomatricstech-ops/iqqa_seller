import { useState } from 'react'
import { Crosshair, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, Field } from '../../components/ui'
import CoverageMap from '../coverage/CoverageMap'
import '../coverage/coverage.css'

const fallbackCenter = { latitude: 12.9716, longitude: 77.5946 }
export const emptyCoverage = () => ({ center: { latitude: '', longitude: '' }, radiusKm: 10, exclusions: [] })

export default function CoverageEditor({ value, onChange, onEditingChange = () => {}, locate = false }) {
  const [draft, setDraft] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locating, setLocating] = useState(false)
  const { center, radiusKm, exclusions } = value
  const pinSet = center.latitude !== '' && center.longitude !== '' &&
    Math.abs(center.latitude) <= 85 && Math.abs(center.longitude) <= 180
  const mapCoverage = {
    center: pinSet ? { latitude: Number(center.latitude), longitude: Number(center.longitude) } : fallbackCenter,
    radiusKm: radiusKm >= 0.1 && radiusKm <= 10 ? Number(radiusKm) : 10,
    exclusions,
  }

  function setCenter(point) {
    onChange((current) => ({ ...current, center: point }))
  }
  function start(area) {
    setDraft(area)
    onEditingChange(!!area)
  }
  function useLocation() {
    if (!navigator.geolocation) return setLocationError('Location is unavailable in this browser. Use the map or enter coordinates.')
    setLocating(true)
    setLocationError('')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setCenter({
        latitude: Number(coords.latitude.toFixed(6)),
        longitude: Number(coords.longitude.toFixed(6)),
      })
      setLocating(false)
    }, () => {
      setLocating(false)
      setLocationError('Could not access your location. Place the pin manually or enter coordinates.')
    }, { enableHighAccuracy: true, timeout: 12000 })
  }
  function saveArea() {
    if (!draft.name.trim() || draft.points.length < 3) return
    onChange({ ...value, exclusions: [...exclusions.filter((item) => item.id !== draft.id), { ...draft, name: draft.name.trim() }] })
    start(null)
  }

  return <div className="min-w-0 space-y-4 sm:col-span-2">
    <div className="grid gap-4 sm:grid-cols-2">
      {['latitude', 'longitude'].map((field) => <Field key={field} label={field === 'latitude' ? 'Latitude' : 'Longitude'}
        type="number" step="any" min={field === 'latitude' ? -85 : -180} max={field === 'latitude' ? 85 : 180}
        value={center[field]} required onChange={(event) => setCenter({ ...center, [field]: event.target.value === '' ? '' : Number(event.target.value) })} />)}
      <Field label="Delivery radius (km)" type="number" min="0.1" max="10" step="any" value={radiusKm} required
        onChange={(event) => onChange({ ...value, radiusKm: event.target.value === '' ? '' : Number(event.target.value) })} />
      {locate && <Button className="self-end" onClick={useLocation} disabled={locating || !!draft}><Crosshair size={16} />{locating ? 'Finding location...' : 'Use current location'}</Button>}
    </div>
    {locationError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{locationError}</p>}
    <p className="text-xs text-muted">{draft ? 'Click to add vertices. Drag an existing vertex to reposition it.' : 'Click the map or drag the pin to mark the exact shop location.'}</p>
    <div className="overflow-hidden rounded-xl border border-line shadow-xs">
      <CoverageMap coverage={mapCoverage} draft={draft} onCenterChange={setCenter}
        onAddPoint={(point) => setDraft((current) => current && current.points.length < 20
          ? { ...current, points: [...current.points, point] } : current)}
        onMovePoint={(index, point) => setDraft((current) => current &&
          ({ ...current, points: current.points.map((value, i) => i === index ? point : value) }))} />
    </div>
    <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-muted">
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1">
        <span className="size-2 rounded-full bg-[#28734a]" aria-hidden="true" /> Green: delivery radius
      </span>
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1">
        <span className="size-2 rounded-full bg-[#a9362e]" aria-hidden="true" /> Red: excluded areas
      </span>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
      <h3 className="text-base font-bold tracking-tight text-ink">Excluded areas</h3>
      {!draft && <Button disabled={exclusions.length >= 6} onClick={() => start({ id: crypto.randomUUID(), name: '', points: [] })}><Plus size={15} /> Draw area</Button>}
    </div>
    {draft ? <div className="rounded-xl border border-line bg-canvas/50 p-4">
      <Field label="Area name" maxLength={80} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
      <p className="my-2.5 text-xs text-muted">{draft.points.length} of 20 vertices. Three are required.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" onClick={() => setDraft({ ...draft, points: draft.points.slice(0, -1) })} disabled={!draft.points.length}>Remove last vertex</Button>
        <Button onClick={() => start(null)}>Cancel area</Button>
        <Button variant="primary" onClick={saveArea} disabled={!draft.name.trim() || draft.points.length < 3}>Save area</Button>
      </div>
    </div> : exclusions.length ? <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {exclusions.map((area) => <li key={area.id} className="flex items-center justify-between gap-2 px-4 py-2.5 transition-colors hover:bg-canvas/50">
        <span className="break-all text-sm font-medium text-ink">{area.name}</span><div className="flex gap-1.5">
          <Button className="min-h-8 p-1.5" aria-label={'Edit ' + area.name} variant="ghost" onClick={() => start(area)}><Pencil size={15} /></Button>
          <Button className="min-h-8 p-1.5" aria-label={'Remove ' + area.name} variant="danger"
            onClick={() => onChange({ ...value, exclusions: exclusions.filter(({ id }) => id !== area.id) })}><Trash2 size={15} /></Button>
        </div>
      </li>)}
    </ul> : <p className="rounded-xl border border-line bg-canvas/40 px-4 py-3 text-sm text-muted">No exclusions configured.</p>}
  </div>
}

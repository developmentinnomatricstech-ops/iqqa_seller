import { useEffect, useRef, useState } from 'react'
import { LocateFixed } from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '../../components/ui'

const position = ({ latitude, longitude }) => [latitude, longitude]
const coordinate = ({ lat, lng }) => ({ latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) })
const vertexIcon = L.divIcon({
  className: 'coverage-map-vertex',
  html: '<span></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

function fitCoverage(map, center, radiusKm) {
  const bounds = L.latLng(position(center)).toBounds(radiusKm * 2000)
  map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 })
}

export default function CoverageMap({ coverage, draft, onAddPoint, onMovePoint, onCenterChange }) {
  const element = useRef(null)
  const map = useRef(null)
  const [tileError, setTileError] = useState(false)
  const { center, radiusKm, exclusions } = coverage

  useEffect(() => {
    const instance = L.map(element.current, { maxZoom: 19, zoomControl: true })
    map.current = instance
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).on('tileerror', () => setTileError(true)).addTo(instance)
    const resize = new ResizeObserver(() => instance.invalidateSize({ pan: false }))
    resize.observe(element.current)
    return () => {
      resize.disconnect()
      instance.remove()
      map.current = null
    }
  }, [])

  const { latitude, longitude } = center
  useEffect(() => {
    fitCoverage(map.current, { latitude, longitude }, radiusKm)
  }, [latitude, longitude, radiusKm])

  useEffect(() => {
    const instance = map.current
    const layers = L.layerGroup().addTo(instance)
    L.circle(position(center), {
      radius: radiusKm * 1000, color: '#28734a', weight: 2, fillColor: '#54b883',
      fillOpacity: 0.26, interactive: false,
    }).addTo(layers)
    for (const area of exclusions) {
      if (area.id === draft?.id) continue
      L.polygon(area.points.map(position), {
        color: '#a9362e', weight: 2, fillColor: '#e56d67', fillOpacity: 0.64, interactive: false,
      }).addTo(layers)
    }
    if (onCenterChange && !draft) {
      const pin = L.marker(position(center), {
        draggable: true, title: 'Shop location', bubblingMouseEvents: false,
        icon: L.divIcon({ className: 'coverage-map-vertex shop-map-pin', html: '<span></span>', iconSize: [24, 24], iconAnchor: [12, 12] }),
      })
      pin.on('dragend', () => onCenterChange(coordinate(pin.getLatLng().wrap())))
      pin.addTo(layers)
    } else L.circleMarker(position(center), {
      radius: 7, color: '#fff', weight: 2, fillColor: '#191918', fillOpacity: 1, interactive: false,
    }).addTo(layers)
    if (draft) {
      const path = draft.points.map(position)
      const style = { color: '#a9362e', fillColor: '#e56d67', fillOpacity: 0.6, dashArray: '5 4', interactive: false }
      if (path.length >= 3) L.polygon(path, style).addTo(layers)
      else if (path.length === 2) L.polyline(path, style).addTo(layers)
      path.forEach((point, index) => {
        const marker = L.marker(point, { icon: vertexIcon, draggable: true, bubblingMouseEvents: false, title: `Vertex ${index + 1}` })
        marker.on('dragend', () => onMovePoint(index, coordinate(marker.getLatLng())))
        marker.addTo(layers)
      })
      const addPoint = (event) => onAddPoint(coordinate(event.latlng))
      instance.doubleClickZoom.disable()
      instance.on('click', addPoint)
      return () => {
        instance.off('click', addPoint)
        instance.doubleClickZoom.enable()
        layers.remove()
      }
    }
    if (onCenterChange) {
      const moveCenter = (event) => onCenterChange(coordinate(event.latlng.wrap()))
      instance.on('click', moveCenter)
      return () => { instance.off('click', moveCenter); layers.remove() }
    }
    return () => layers.remove()
  }, [center, radiusKm, exclusions, draft, onAddPoint, onMovePoint, onCenterChange])

  // Keep drawing state on the wrapper so Leaflet retains its map element classes.
  return <div className={`relative isolate${draft ? ' coverage-map-drawing' : ''}`}>
    <div ref={element} className="coverage-map h-[390px] w-full sm:h-[480px]"
      aria-label="Map showing shop location, delivery radius and excluded areas" />
    <Button className="absolute right-3 top-3 z-[900] p-2 shadow-sm" title="Fit delivery radius" aria-label="Fit delivery radius"
      onClick={() => fitCoverage(map.current, center, radiusKm)}><LocateFixed size={17} /></Button>
    {tileError && <p className="absolute bottom-6 left-2 z-[800] rounded bg-surface/95 px-2 py-1 text-xs text-muted" role="status">
      Some map tiles could not load. Coverage overlays are still available.
    </p>}
  </div>
}

import { useEffect, useRef, useState } from 'react'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const position = ({ latitude, longitude }) => [latitude, longitude]
const coordinate = ({ lat, lng }) => ({ latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) })
const vertexIcon = L.divIcon({
  className: 'coverage-map-vertex',
  html: '<span></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})
const shopPinIcon = L.divIcon({
  className: 'shop-map-pin-marker',
  html: `<svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M16 40.5C16 40.5 29.5 26.8 29.5 15.5C29.5 8.04416 23.4558 2 16 2C8.54416 2 2.5 8.04416 2.5 15.5C2.5 26.8 16 40.5 16 40.5Z" fill="#EA4335" stroke="#FFFFFF" stroke-width="2.5"/>
    <circle cx="16" cy="15.5" r="5.5" fill="#960A0A"/>
  </svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 40],
})

const googleTileUrl = (type) => `https://mt{s}.google.com/vt/lyrs=${type === 'satellite' ? 'y' : 'm'}&x={x}&y={y}&z={z}`
const osmTileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

function fitCoverage(map, center, radiusKm) {
  const bounds = L.latLng(position(center)).toBounds(radiusKm * 2000)
  map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 })
}

export default function CoverageMap({ coverage, draft, onAddPoint, onMovePoint, onCenterChange }) {
  const element = useRef(null)
  const map = useRef(null)
  const tiles = useRef(null)
  const fallbackUsed = useRef(false)
  const [tileError, setTileError] = useState(false)
  const [mapType, setMapType] = useState('roadmap')
  const { center, radiusKm, exclusions } = coverage

  useEffect(() => {
    const instance = L.map(element.current, { maxZoom: 20, zoomControl: false })
    map.current = instance
    const layer = L.tileLayer(googleTileUrl('roadmap'), {
      maxZoom: 20,
      subdomains: ['0', '1', '2', '3'],
      attribution: '&copy; Google Maps',
    })
    layer.on('tileerror', () => {
      if (!fallbackUsed.current) {
        fallbackUsed.current = true
        layer.setUrl(osmTileUrl)
        return
      }
      setTileError(true)
    })
    layer.addTo(instance)
    tiles.current = layer
    const resize = new ResizeObserver(() => instance.invalidateSize({ pan: false }))
    resize.observe(element.current)
    return () => {
      resize.disconnect()
      instance.remove()
      map.current = null
      tiles.current = null
    }
  }, [])

  useEffect(() => {
    if (!tiles.current || fallbackUsed.current) return
    tiles.current.setUrl(googleTileUrl(mapType))
  }, [mapType])

  const { latitude, longitude } = center
  useEffect(() => {
    fitCoverage(map.current, { latitude, longitude }, radiusKm)
  }, [latitude, longitude, radiusKm])

  useEffect(() => {
    const instance = map.current
    const layers = L.layerGroup().addTo(instance)
    L.circle(position(center), {
      radius: radiusKm * 1000, color: '#1e8e3e', weight: 2.5, fillColor: '#34a853',
      fillOpacity: 0.22, interactive: false,
    }).addTo(layers)
    for (const area of exclusions) {
      if (area.id === draft?.id) continue
      L.polygon(area.points.map(position), {
        color: '#d93025', weight: 2, fillColor: '#ea4335', fillOpacity: 0.45, interactive: false,
      }).addTo(layers)
    }
    if (onCenterChange && !draft) {
      const pin = L.marker(position(center), {
        draggable: true, title: 'Shop location', bubblingMouseEvents: false,
        icon: shopPinIcon,
      })
      pin.on('dragend', () => onCenterChange(coordinate(pin.getLatLng().wrap())))
      pin.addTo(layers)
    } else L.circleMarker(position(center), {
      radius: 7, color: '#fff', weight: 2.5, fillColor: '#ea4335', fillOpacity: 1, interactive: false,
    }).addTo(layers)
    if (draft) {
      const path = draft.points.map(position)
      const style = { color: '#d93025', fillColor: '#ea4335', fillOpacity: 0.45, dashArray: '5 4', interactive: false }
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
  return <div className={`relative isolate${draft ? ' coverage-map-drawing' : ''}${mapType === 'satellite' ? ' coverage-map-satellite' : ''}`}>
    <div ref={element} className="coverage-map h-[320px] w-full sm:h-[440px] lg:h-[480px]"
      aria-label="Map showing shop location, delivery radius and excluded areas" />

    <div className="gmap-control-group absolute left-3 top-3 z-[900] flex overflow-hidden rounded-lg">
      <button type="button" onClick={() => setMapType('roadmap')}
        className={`px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 ${mapType === 'roadmap' ? 'gmap-tab-active' : 'gmap-tab'}`}>
        Map
      </button>
      <button type="button" onClick={() => setMapType('satellite')}
        className={`border-l border-black/10 px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 dark:border-white/10 ${mapType === 'satellite' ? 'gmap-tab-active' : 'gmap-tab'}`}>
        Satellite
      </button>
    </div>

    <div className="absolute bottom-7 right-3 z-[900] flex flex-col gap-2">
      <button type="button" title="Fit delivery radius" aria-label="Fit delivery radius"
        onClick={() => fitCoverage(map.current, center, radiusKm)}
        className="gmap-control-group grid size-9 place-items-center rounded-lg transition-all duration-150 hover:bg-canvas active:scale-92">
        <LocateFixed size={17} />
      </button>
      <div className="gmap-control-group flex flex-col overflow-hidden rounded-lg">
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => map.current?.zoomIn()}
          className="grid size-9 place-items-center transition-all duration-150 hover:bg-canvas active:scale-92">
          <Plus size={16} />
        </button>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => map.current?.zoomOut()}
          className="grid size-9 place-items-center border-t border-black/10 transition-all duration-150 hover:bg-canvas active:scale-92 dark:border-white/10">
          <Minus size={16} />
        </button>
      </div>
    </div>

    {tileError && <p className="absolute bottom-6 left-2 z-[800] rounded bg-surface/95 px-2 py-1 text-xs text-muted" role="status">
      Some map tiles could not load. Coverage overlays are still available.
    </p>}
  </div>
}

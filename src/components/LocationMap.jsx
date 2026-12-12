import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// A small map with a pin on the GPS position. The pin can be dragged
// if the GPS is a little off. Map tiles need internet; the position itself does not.
export default function LocationMap({ coords, onMove }) {
  const boxRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove

  useEffect(() => {
    const map = L.map(boxRef.current, {
      center: [coords.lat, coords.lng],
      zoom: 17,
      dragging: false, // one finger scrolls the page, not the map
      scrollWheelZoom: false,
      attributionControl: true
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map)
    const icon = L.divIcon({ className: 'map-pin', html: '<span>📍</span>', iconSize: [48, 48], iconAnchor: [24, 44] })
    const marker = L.marker([coords.lat, coords.lng], { icon, draggable: true, autoPan: true }).addTo(map)
    marker.on('dragend', () => {
      const p = marker.getLatLng()
      onMoveRef.current({ lat: p.lat, lng: p.lng })
    })
    mapRef.current = map
    markerRef.current = marker
    return () => map.remove()
  }, [])

  // Follow new GPS readings.
  useEffect(() => {
    if (!mapRef.current) return
    const current = markerRef.current.getLatLng()
    if (current.lat !== coords.lat || current.lng !== coords.lng) {
      markerRef.current.setLatLng([coords.lat, coords.lng])
      mapRef.current.setView([coords.lat, coords.lng])
    }
  }, [coords.lat, coords.lng])

  return <div className="location-map" ref={boxRef} role="img" aria-label="מפה עם סיכה במקום התאונה" />
}

import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Ghaziabad District, Uttar Pradesh, India — default map center & rural hub
const GHAZIABAD_CENTER = [28.6692, 77.4538]
const MURADNAGAR_HUB = [28.7740, 77.4980]

export default function FacilityMap({ facilities = [], height = 400, highlightId = null, onSelect }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current).setView(GHAZIABAD_CENTER, 11)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | Ghaziabad, UP — SIMULATED DEMO DATA',
      maxZoom: 18,
    }).addTo(map)
    mapRef.current = map
    layerRef.current = L.layerGroup().addTo(map)

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !layerRef.current) return
    layerRef.current.clearLayers()

    // Origin village marker (Muradnagar Rural Cluster, Ghaziabad)
    L.circleMarker(MURADNAGAR_HUB, {
      radius: 8,
      color: '#1d4ed8',
      fillColor: '#3b82f6',
      fillOpacity: 0.9,
      weight: 2,
    })
      .bindPopup('<strong>Demo Rural Origin: Muradnagar, Ghaziabad (UP)</strong><br/>Simulated Patient Reference Point')
      .addTo(layerRef.current)

    const bounds = [GHAZIABAD_CENTER, MURADNAGAR_HUB]
    facilities.forEach((f) => {
      if (f.latitude == null || f.longitude == null) return
      const isHighlighted = highlightId && (f.facility_id === highlightId || f.id === highlightId)
      const isClosed = f.operating_status === 'CLOSED'
      const color = isHighlighted
        ? '#1d4ed8'
        : isClosed
        ? '#dc2626'
        : f.emergency_available
        ? '#15803d'
        : '#d97706'

      const marker = L.circleMarker([f.latitude, f.longitude], {
        radius: isHighlighted ? 12 : 8.5,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      })
      const scoreText = f.suitability_score != null ? `<br/><b>Suitability Score:</b> ${f.suitability_score}/100` : ''
      const distText = f.distance_km != null ? `<br/><b>Distance:</b> ${f.distance_km} km` : ''
      marker.bindPopup(
        `<div style="min-width:205px;font-family:Inter,sans-serif">
          <div style="font-weight:700;color:#14532d">${f.name}</div>
          <div style="font-size:12px;color:#4b6154">${f.facility_type} • ${f.village}, Ghaziabad (UP)</div>
          <div style="font-size:12px;margin-top:4px">
            <b>Status:</b> ${f.operating_status} | <b>Workload:</b> ${Math.round(f.workload_percent || 0)}%
            ${scoreText}${distText}
          </div>
          <div style="font-size:11px;color:#b45309;margin-top:4px;font-weight:600">SIMULATED DEMO DATA — Not verified real-time</div>
        </div>`
      )
      marker.on('click', () => onSelect?.(f))
      marker.addTo(layerRef.current)
      bounds.push([f.latitude, f.longitude])
    })

    if (bounds.length > 2) {
      mapRef.current.fitBounds(bounds, { padding: [32, 32], maxZoom: 12 })
    } else {
      mapRef.current.setView(GHAZIABAD_CENTER, 11)
    }
  }, [facilities, highlightId, onSelect])

  return (
    <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border)', position: 'relative' }}>
      <div ref={containerRef} style={{ width: '100%', height }} />
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 500,
          background: 'rgba(255,255,255,0.95)',
          padding: '0.28rem 0.65rem',
          borderRadius: 999,
          fontSize: '0.72rem',
          fontWeight: 700,
          color: '#14532d',
          border: '1px solid var(--border)',
        }}
      >
        Ghaziabad, Uttar Pradesh • SIMULATED DEMO DATA
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          zIndex: 500,
          background: 'rgba(255,255,255,0.95)',
          padding: '0.35rem 0.65rem',
          borderRadius: 9,
          fontSize: '0.73rem',
          display: 'flex',
          gap: '0.65rem',
          border: '1px solid var(--border)',
          flexWrap: 'wrap',
        }}
      >
        <span><b style={{ color: '#15803d' }}>●</b> Emergency Ready</span>
        <span><b style={{ color: '#d97706' }}>●</b> General / PHC</span>
        <span><b style={{ color: '#dc2626' }}>●</b> Closed</span>
        <span><b style={{ color: '#1d4ed8' }}>●</b> Hub / Recommended</span>
      </div>
    </div>
  )
}

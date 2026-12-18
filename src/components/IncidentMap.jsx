import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { PRIORITY_STYLE } from './ui.jsx'

const PAKISTAN_CENTER = [30.3753, 69.3451]

export default function IncidentMap({ incidents, selectedId, onSelect }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: true, scrollWheelZoom: false }).setView(PAKISTAN_CENTER, 5)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    // Enable wheel zoom only after the user clicks the map (avoids scroll traps on mobile/desktop).
    map.current.on('click', () => map.current.scrollWheelZoom.enable())
    return () => map.current.remove()
  }, [])

  useEffect(() => {
    const g = layer.current
    g.clearLayers()
    const pts = []
    // Draw lower priorities first so critical markers sit on top.
    const order = { Low: 0, Medium: 1, High: 2, Critical: 3 }
    ;[...incidents]
      .filter((i) => i.coords)
      .sort((a, b) => order[a.priority] - order[b.priority])
      .forEach((i) => {
        const selected = i.id === selectedId
        const color = i.status === 'Resolved' ? '#94a3b8' : PRIORITY_STYLE[i.priority].dot
        const m = L.circleMarker(i.coords, {
          radius: selected ? 13 : i.priority === 'Critical' ? 10 : 8,
          color: selected ? '#0f172a' : '#ffffff',
          weight: selected ? 3 : 2,
          fillColor: color,
          fillOpacity: 0.95,
        })
        m.bindTooltip(`<strong>${i.type}</strong> · ${escapeHtml(i.location)}<br/>${i.priority} · ${i.status}`, {
          direction: 'top',
          offset: [0, -6],
        })
        m.on('click', () => onSelect(i.id))
        m.addTo(g)
        pts.push(i.coords)
      })
    if (!selectedId && pts.length) {
      map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 7 })
    }
  }, [incidents, selectedId, onSelect])

  useEffect(() => {
    const inc = incidents.find((i) => i.id === selectedId)
    if (inc?.coords) map.current.flyTo(inc.coords, Math.max(map.current.getZoom(), 9), { duration: 0.6 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  return (
    <div className="relative">
      <div ref={el} className="h-[320px] w-full sm:h-[420px]" role="region" aria-label="Map of reported emergencies" />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-white/95 px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200">
        {['Critical', 'High', 'Medium', 'Low'].map((p) => (
          <span key={p} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: PRIORITY_STYLE[p].dot }} />
            {p}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
          Resolved
        </span>
      </div>
    </div>
  )
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

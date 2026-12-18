import { Waves, Activity, Flame, CircleAlert, Copy } from 'lucide-react'

export const PRIORITY_STYLE = {
  Critical: { badge: 'bg-red-600 text-white', dot: '#dc2626', text: 'text-red-700' },
  High: { badge: 'bg-orange-100 text-orange-800 ring-1 ring-orange-300', dot: '#ea580c', text: 'text-orange-700' },
  Medium: { badge: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200', dot: '#d97706', text: 'text-amber-700' },
  Low: { badge: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200', dot: '#64748b', text: 'text-slate-600' },
}

export const STATUS_STYLE = {
  Pending: 'text-slate-700 bg-white ring-1 ring-slate-300',
  'In Progress': 'text-[#2f5d8c] bg-[#eef3f9] ring-1 ring-[#c9d8ea]',
  Resolved: 'text-emerald-800 bg-emerald-50 ring-1 ring-emerald-200',
}

export function PriorityBadge({ priority, size = 'sm' }) {
  const s = PRIORITY_STYLE[priority]
  return (
    <span
      className={`inline-flex items-center rounded-md font-semibold ${s.badge} ${
        size === 'lg' ? 'px-2.5 py-1 text-sm' : 'px-2 py-0.5 text-xs'
      }`}
    >
      {priority}
    </span>
  )
}

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>
      {status}
    </span>
  )
}

export function DuplicateBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
      <Copy size={12} aria-hidden /> Possible duplicate
    </span>
  )
}

const TYPE_ICON = { Flood: Waves, Earthquake: Activity, Fire: Flame, Other: CircleAlert }

export function TypeIcon({ type, size = 18, className = '' }) {
  const Icon = TYPE_ICON[type] || CircleAlert
  return <Icon size={size} className={className} aria-hidden />
}

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}

export function formatTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

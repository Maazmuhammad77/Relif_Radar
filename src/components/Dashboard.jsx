import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, ChevronRight, Info } from 'lucide-react'
import { PRIORITIES, TYPES } from '../lib/analysis.js'
import IncidentMap from './IncidentMap.jsx'
import IncidentDetails from './IncidentDetails.jsx'
import { PriorityBadge, StatusBadge, DuplicateBadge, TypeIcon, timeAgo } from './ui.jsx'

const RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 }
const STATUS_RANK = { Pending: 0, 'In Progress': 1, Resolved: 2 }

export default function Dashboard({ store }) {
  const { incidents, setStatus, confirmDuplicate, dismissDuplicate, resetDemo } = store
  const [priority, setPriority] = useState('All')
  const [type, setType] = useState('All')
  const [showResolved, setShowResolved] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const select = useCallback((id) => setSelectedId(id), [])
  const previousIds = useRef(new Set(incidents.map((i) => i.id)))

  useEffect(() => {
    const hiddenNewReport = incidents.some((i) =>
      !previousIds.current.has(i.id) && !i.duplicateOf &&
      ((priority !== 'All' && i.priority !== priority) || (type !== 'All' && i.type !== type) ||
        (!showResolved && i.status === 'Resolved'))
    )
    previousIds.current = new Set(incidents.map((i) => i.id))
    if (hiddenNewReport) {
      setPriority('All')
      setType('All')
      setShowResolved(true)
    }
  }, [incidents, priority, type, showResolved])

  // Confirmed duplicates are grouped into their parent, so they don't count twice.
  const active = useMemo(() => incidents.filter((i) => !i.duplicateOf), [incidents])

  const stats = useMemo(
    () => ({
      total: active.length,
      critical: active.filter((i) => i.priority === 'Critical' && i.status !== 'Resolved').length,
      awaiting: active.filter((i) => i.status === 'Pending').length,
    }),
    [active]
  )

  const filtered = useMemo(
    () =>
      active
        .filter((i) => priority === 'All' || i.priority === priority)
        .filter((i) => type === 'All' || i.type === type)
        .filter((i) => showResolved || i.status !== 'Resolved')
        .sort(
          (a, b) =>
            STATUS_RANK[a.status === 'Resolved' ? 'Resolved' : 'Pending'] -
              STATUS_RANK[b.status === 'Resolved' ? 'Resolved' : 'Pending'] ||
            RANK[a.priority] - RANK[b.priority] ||
            new Date(b.createdAt) - new Date(a.createdAt)
        ),
    [active, priority, type, showResolved]
  )

  const linkedCount = (id) => incidents.filter((i) => i.duplicateOf === id).length
  const selected = incidents.find((i) => i.id === selectedId) || null

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Emergency Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">For response coordinators. Most urgent unresolved reports are listed first.</p>
        </div>
        <button
          onClick={() => { resetDemo(); setSelectedId(null) }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <RotateCcw size={14} aria-hidden /> Reset demo data
        </button>
      </div>

      {/* Summary */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Total incidents" value={stats.total} />
        <Stat label="Critical" value={stats.critical} tone="red" />
        <Stat label="Awaiting response" value={stats.awaiting} tone="orange" />
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
        Priorities are automated suggestions from report text. All reports are unverified until a coordinator reviews them.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <IncidentMap incidents={filtered} selectedId={selectedId} onSelect={select} />
          </div>

          {/* Filters */}
          <div className="rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-semibold text-slate-900">
                Incidents <span className="font-normal text-slate-500">({filtered.length})</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <Select label="Priority" value={priority} onChange={setPriority} options={PRIORITIES} />
                <Select label="Type" value={type} onChange={setType} options={TYPES} />
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={showResolved}
                    onChange={(e) => setShowResolved(e.target.checked)}
                    className="h-4 w-4 accent-[#2f5d8c]"
                  />
                  Show resolved
                </label>
              </div>
            </div>

            {filtered.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No incidents match these filters.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filtered.map((i) => {
                  const isSel = i.id === selectedId
                  const linked = linkedCount(i.id)
                  return (
                    <li key={i.id}>
                      <button
                        onClick={() => select(i.id)}
                        aria-current={isSel ? 'true' : undefined}
                        className={`flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50 ${
                          isSel ? 'bg-[#eef3f9]' : ''
                        } ${i.status === 'Resolved' ? 'opacity-60' : ''}`}
                      >
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                            i.priority === 'Critical' && i.status !== 'Resolved' ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <TypeIcon type={i.type} size={18} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="truncate font-semibold text-slate-900">{i.location}</span>
                            <span className="text-sm text-slate-500">· {i.type}</span>
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            <PriorityBadge priority={i.priority} />
                            <StatusBadge status={i.status} />
                            {i.possibleDuplicateOf && <DuplicateBadge />}
                            {linked > 0 && (
                              <span className="text-xs text-slate-500">+{linked} linked report{linked > 1 ? 's' : ''}</span>
                            )}
                          </span>
                        </span>
                        <span className="hidden shrink-0 text-xs text-slate-500 sm:block">{timeAgo(i.createdAt)}</span>
                        <ChevronRight size={18} className="shrink-0 text-slate-400" aria-hidden />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <IncidentDetails
            incident={selected}
            all={incidents}
            onClose={() => setSelectedId(null)}
            onStatus={setStatus}
            onConfirmDup={confirmDuplicate}
            onDismissDup={dismissDuplicate}
            onSelect={select}
          />
        </div>
      </div>
    </main>
  )
}

function Stat({ label, value, tone }) {
  const color = tone === 'red' ? 'text-red-600' : tone === 'orange' ? 'text-orange-600' : 'text-slate-900'
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
      <p className={`mt-1 text-2xl font-bold sm:text-3xl ${color}`}>{value}</p>
    </div>
  )
}

function Select({ label, value, onChange, options }) {
  const id = `f-${label.toLowerCase()}`
  return (
    <span className="inline-flex items-center">
      <label htmlFor={id} className="sr-only">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#2f5d8c] focus:outline-none"
      >
        <option value="All">All {label === 'Type' ? 'types' : 'priorities'}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </span>
  )
}

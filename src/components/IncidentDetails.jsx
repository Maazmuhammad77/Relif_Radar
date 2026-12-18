import { X, MapPin, Clock, Users, AlertTriangle, Info, Check } from 'lucide-react'
import { STATUSES } from '../lib/analysis.js'
import { PriorityBadge, StatusBadge, TypeIcon, formatTime, timeAgo } from './ui.jsx'

export default function IncidentDetails({ incident, all, onClose, onStatus, onConfirmDup, onDismissDup, onSelect }) {
  if (!incident) {
    return (
      <div className="hidden h-full min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center lg:flex">
        <MapPin size={28} className="text-slate-400" aria-hidden />
        <p className="mt-3 font-medium text-slate-700">Select an incident</p>
        <p className="mt-1 text-sm text-slate-500">Choose a report from the list or the map to see its details and update its status.</p>
      </div>
    )
  }

  const dupParent = incident.possibleDuplicateOf && all.find((i) => i.id === incident.possibleDuplicateOf)
  const groupedInto = incident.duplicateOf && all.find((i) => i.id === incident.duplicateOf)
  const linked = all.filter((i) => i.duplicateOf === incident.id)

  return (
    <>
      {/* Mobile backdrop */}
      <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} aria-hidden />
      <aside
        className="fixed inset-x-0 bottom-0 z-40 max-h-[88vh] overflow-y-auto rounded-t-2xl bg-white p-5 lg:static lg:z-auto lg:max-h-none lg:rounded-2xl lg:border lg:border-slate-200 lg:p-6"
        aria-label={`Details for incident ${incident.id}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-slate-500">{incident.id}</p>
            <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-slate-900">
              <TypeIcon type={incident.type} size={20} className="text-slate-500" />
              {incident.type}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={incident.priority} size="lg" />
          <StatusBadge status={incident.status} />
        </div>

        {/* Duplicate warning */}
        {dupParent && (
          <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle size={16} aria-hidden /> Possible duplicate
            </p>
            <p className="mt-1">
              Similar to{' '}
              <button className="font-semibold underline" onClick={() => onSelect(dupParent.id)}>
                {dupParent.id}
              </button>{' '}
              — same area, same type and similar description.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => onConfirmDup(incident.id, dupParent.id)}
                className="h-9 rounded-lg bg-amber-600 px-3 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Group with {dupParent.id}
              </button>
              <button
                onClick={() => onDismissDup(incident.id)}
                className="h-9 rounded-lg border border-amber-300 bg-white px-3 text-sm font-semibold text-amber-900 hover:bg-amber-100"
              >
                Not a duplicate
              </button>
            </div>
          </div>
        )}
        {groupedInto && (
          <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
            Grouped with{' '}
            <button className="font-semibold text-[#2f5d8c] underline" onClick={() => onSelect(groupedInto.id)}>
              {groupedInto.id}
            </button>
            .
          </p>
        )}

        <dl className="mt-5 space-y-4 text-sm">
          <Item icon={MapPin} label="Location">
            {incident.location}
            {!incident.coords && <span className="block text-xs text-slate-500">Not shown on map — area not recognised</span>}
          </Item>
          <Item icon={Clock} label="Reported">
            {formatTime(incident.createdAt)} <span className="text-slate-500">· {timeAgo(incident.createdAt)}</span>
          </Item>
          <Item icon={Users} label="People affected">
            {incident.affected == null ? <span className="text-slate-500">Not given</span> : incident.affected}
          </Item>
        </dl>

        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-900">Description</h3>
          <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{incident.description}</p>
        </div>

        {linked.length > 0 && (
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-slate-900">Linked reports ({linked.length})</h3>
            <ul className="mt-1 space-y-1 text-sm">
              {linked.map((l) => (
                <li key={l.id}>
                  <button className="text-[#2f5d8c] underline" onClick={() => onSelect(l.id)}>{l.id}</button>{' '}
                  <span className="text-slate-500">· {timeAgo(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            <strong>Suggested priority</strong> based on: {incident.reasons.join('; ')}. Automated suggestion — verify
            before acting.
          </span>
        </div>

        {/* Status update */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-semibold text-slate-900">Update response status</h3>
          <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Response status">
            {STATUSES.map((s) => {
              const active = incident.status === s
              return (
                <button
                  key={s}
                  role="radio"
                  aria-checked={active}
                  onClick={() => !active && onStatus(incident.id, s)}
                  className={`inline-flex h-12 items-center justify-center gap-1 rounded-xl border-2 text-sm font-semibold ${
                    active
                      ? 'border-[#2f5d8c] bg-[#2f5d8c] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {active && <Check size={16} aria-hidden />}
                  {s}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-slate-900">Activity</h3>
          <ol className="mt-2 space-y-1.5 text-sm text-slate-600">
            {[...incident.history].reverse().map((h, idx) => (
              <li key={idx} className="flex justify-between gap-3">
                <span>{h.text}</span>
                <span className="shrink-0 text-slate-400">{timeAgo(h.at)}</span>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </>
  )
}

function Item({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon size={18} className="mt-0.5 shrink-0 text-slate-400" aria-hidden />
      <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-0.5 font-medium text-slate-900">{children}</dd>
      </div>
    </div>
  )
}

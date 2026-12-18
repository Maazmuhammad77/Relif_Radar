import { useCallback, useEffect, useRef, useState } from 'react'
import { suggestPriority, findPossibleDuplicate, PRIORITIES, STATUSES, TYPES } from './analysis.js'
import { coordsFor } from './locations.js'
import { SAMPLE_REPORTS } from '../data/sampleReports.js'

const KEY = 'reliefradar.incidents.v1'

const nextId = (list) => {
  const ids = new Set(list.map((incident) => incident.id))
  let number = 1041
  while (ids.has(`RR-${number}`)) number++
  return `RR-${number}`
}

// Builds a full incident record from raw form input, running the analysis.
export function buildIncident(input, existing) {
  const createdAt = input.createdAt || new Date().toISOString()
  const base = {
    id: nextId(existing),
    type: input.type,
    location: input.location.trim(),
    description: input.description.trim(),
    affected: input.affected === '' || input.affected == null ? null : Number(input.affected),
    createdAt,
    status: input.status || 'Pending',
    coords: coordsFor(input.location),
  }
  const { priority, reasons } = suggestPriority(base)
  const dup = findPossibleDuplicate(base, existing)
  return {
    ...base,
    priority,
    reasons,
    possibleDuplicateOf: dup ? dup.id : null, // flagged, awaiting review
    duplicateOf: null, // set when a coordinator confirms
    history: [{ at: createdAt, text: 'Report received' }],
  }
}

function seed() {
  const list = []
  // Oldest first so duplicates point to the earlier report.
  ;[...SAMPLE_REPORTS]
    .sort((a, b) => b.minutesAgo - a.minutesAgo)
    .forEach((r) => {
      const inc = buildIncident(
        { ...r, createdAt: new Date(Date.now() - r.minutesAgo * 60000).toISOString() },
        list
      )
      list.push(inc)
    })
  return list
}

const isText = (value) => typeof value === 'string' && value.trim().length > 0
const isDate = (value) => isText(value) && Number.isFinite(Date.parse(value))
const isLink = (value) => value == null || isText(value)

function isIncident(incident) {
  return (
    incident &&
    isText(incident.id) &&
    TYPES.includes(incident.type) &&
    isText(incident.location) &&
    isText(incident.description) &&
    isDate(incident.createdAt) &&
    PRIORITIES.includes(incident.priority) &&
    STATUSES.includes(incident.status) &&
    (incident.affected == null || (Number.isFinite(incident.affected) && incident.affected >= 0)) &&
    (incident.coords == null || (Array.isArray(incident.coords) && incident.coords.length === 2 &&
      incident.coords.every(Number.isFinite) && Math.abs(incident.coords[0]) <= 90 && Math.abs(incident.coords[1]) <= 180)) &&
    Array.isArray(incident.reasons) && incident.reasons.every(isText) &&
    Array.isArray(incident.history) && incident.history.every((entry) => entry && isDate(entry.at) && isText(entry.text)) &&
    isLink(incident.possibleDuplicateOf) && isLink(incident.duplicateOf)
  )
}

function parseStoredIncidents(raw) {
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return null
    const seen = new Set()
    const list = data.filter((incident) => {
      if (!isIncident(incident) || seen.has(incident.id)) return false
      seen.add(incident.id)
      return true
    })
    // Preserve a saved empty list and salvage valid records from a damaged list.
    return data.length === 0 || list.length > 0 ? list : null
  } catch {
    return null
  }
}

export function load() {
  try {
    return parseStoredIncidents(localStorage.getItem(KEY)) ?? seed()
  } catch {}
  return seed()
}

export function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function useIncidents() {
  const [incidents, setIncidents] = useState(load)
  const current = useRef(incidents)

  // Persist the initial demo/recovered data once; subsequent changes save before returning.
  useEffect(() => { save(current.current) }, [])

  const commit = useCallback((list) => {
    if (!save(list)) return false
    current.current = list
    setIncidents(list)
    return true
  }, [])

  // Keep multiple tabs (public form + coordinator dashboard) in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) {
        const list = parseStoredIncidents(e.newValue)
        if (list !== null) {
          current.current = list
          setIncidents(list)
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Builds the record from the current list and returns it, so the form can show the result.
  const addReport = (input) => {
    const created = buildIncident(
      { ...input, createdAt: new Date().toISOString(), status: 'Pending' },
      current.current
    )
    if (!commit([...current.current, created])) throw new Error('Report could not be saved')
    return created
  }

  const update = useCallback((id, patch, note) => {
    commit(
      current.current.map((i) =>
        i.id === id
          ? { ...i, ...patch, history: note ? [...i.history, { at: new Date().toISOString(), text: note }] : i.history }
          : i
      )
    )
  }, [commit])

  const setStatus = (id, status) => update(id, { status }, `Status changed to ${status}`)
  const confirmDuplicate = (id, parentId) =>
    update(id, { duplicateOf: parentId, possibleDuplicateOf: null }, `Grouped with ${parentId}`)
  const dismissDuplicate = (id) => update(id, { possibleDuplicateOf: null }, 'Marked as not a duplicate')
  const resetDemo = () => commit(seed())

  return { incidents, addReport, setStatus, confirmDuplicate, dismissDuplicate, resetDemo }
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { suggestPriority, findPossibleDuplicate, PRIORITIES, STATUSES, TYPES } from './analysis.js'
import { coordsFor } from './locations.js'
import { SAMPLE_REPORTS } from '../data/sampleReports.js'

const KEY = 'reliefradar.incidents.v2'
const ORDERED_SAMPLES = [...SAMPLE_REPORTS].sort((a, b) => b.minutesAgo - a.minutesAgo)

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
    isDemo: input.isDemo === true,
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

export function seed(existing = []) {
  const list = [...existing]
  // Oldest first so duplicates point to the earlier report.
  ORDERED_SAMPLES.forEach((r) => {
      const inc = buildIncident(
        { ...r, isDemo: true, createdAt: new Date(Date.now() - r.minutesAgo * 60000).toISOString() },
        list
      )
      list.push(inc)
    })
  return list
}

const isText = (value) => typeof value === 'string' && value.trim().length > 0
const isDate = (value) => isText(value) && Number.isFinite(Date.parse(value))

function restoreIncident(incident) {
  if (!incident || !isText(incident.id) || !TYPES.includes(incident.type) ||
      !isText(incident.location) || !isText(incident.description) || !isDate(incident.createdAt)) return null

  const count = incident.affected == null || incident.affected === '' ? null : Number(incident.affected)
  const affected = Number.isFinite(count) && count >= 0 ? count : null
  const suggestion = suggestPriority({ description: incident.description, affected })
  const coords = incident.coords
  const validCoords = Array.isArray(coords) && coords.length === 2 && coords.every(Number.isFinite) &&
    Math.abs(coords[0]) <= 90 && Math.abs(coords[1]) <= 180
  const history = Array.isArray(incident.history)
    ? incident.history.filter((entry) => entry && isDate(entry.at) && isText(entry.text))
    : []

  // Recover optional metadata without discarding a saved report or changing its identity.
  return {
    ...incident,
    isDemo: incident.isDemo === true,
    affected,
    priority: PRIORITIES.includes(incident.priority) ? incident.priority : suggestion.priority,
    status: STATUSES.includes(incident.status) ? incident.status : 'Pending',
    coords: validCoords ? coords : coordsFor(incident.location),
    reasons: Array.isArray(incident.reasons) && incident.reasons.length && incident.reasons.every(isText)
      ? incident.reasons : suggestion.reasons,
    history: history.length ? history : [{ at: incident.createdAt, text: 'Report received' }],
    possibleDuplicateOf: isText(incident.possibleDuplicateOf) ? incident.possibleDuplicateOf : null,
    duplicateOf: isText(incident.duplicateOf) ? incident.duplicateOf : null,
  }
}

function parseStoredIncidents(raw) {
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return null
    // Recognize the complete, unmarked fixture batch written by the original startup.
    // Requiring every expected ID and exact fixture content avoids treating an individual
    // user report as a demo just because it mentions the same city or emergency.
    const legacySamples = ORDERED_SAMPLES.map((sample, index) => data.find((incident) =>
      incident && incident.isDemo == null && incident.id === `RR-${1041 + index}` &&
      incident.type === sample.type && incident.location === sample.location &&
      incident.description === sample.description && incident.affected === sample.affected
    ))
    const legacyIds = new Set(legacySamples.every(Boolean) ? legacySamples.map((incident) => incident.id) : [])
    const seen = new Set()
    const list = data.filter((incident) => !legacyIds.has(incident?.id)).map(restoreIncident).filter((incident) => {
      if (!incident || seen.has(incident.id)) return false
      seen.add(incident.id)
      return true
    })
    // Preserve a saved empty list and salvage valid records from a damaged list.
    return list
  } catch {
    return null
  }
}

export function load() {
  try {
    // Normal use starts with submitted reports. Samples are loaded only by the demo button.
    return parseStoredIncidents(localStorage.getItem(KEY)) ?? []
  } catch {}
  return []
}

function readSaved() {
  try {
    return parseStoredIncidents(localStorage.getItem(KEY))
  } catch {
    return null
  }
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

  const commit = useCallback((list) => {
    if (!save(list)) return false
    current.current = list
    setIncidents(list)
    return true
  }, [])

  // Storage events update other tabs; focus/pageshow also cover a suspended or restored tab.
  useEffect(() => {
    const sync = () => {
      const list = readSaved()
      if (list !== null) {
        current.current = list
        setIncidents(list)
      }
    }
    try {
      if (localStorage.getItem(KEY) === null) {
        // A fresh dataset must stay empty even when development reloads preserve old React state.
        save([])
        current.current = []
        setIncidents([])
      } else sync()
    } catch {}

    const onStorage = (e) => {
      if (e.key === KEY || e.key === null) sync()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [])

  // Builds the record from the current list and returns it, so the form can show the result.
  const addReport = (input) => {
    const list = readSaved() ?? current.current
    const created = buildIncident(
      { ...input, createdAt: new Date().toISOString(), status: 'Pending' },
      list
    )
    if (!commit([...list, created])) throw new Error('Report could not be saved')
    return created
  }

  const update = useCallback((id, patch, note) => {
    const list = readSaved() ?? current.current
    commit(
      list.map((i) =>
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
  const resetDemo = () => commit(seed((readSaved() ?? current.current).filter((incident) => !incident.isDemo)))

  return { incidents, addReport, setStatus, confirmDuplicate, dismissDuplicate, resetDemo }
}

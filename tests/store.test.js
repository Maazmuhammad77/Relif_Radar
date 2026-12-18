import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { buildIncident, load, save } from '../src/lib/store.js'
import { SAMPLE_REPORTS } from '../src/data/sampleReports.js'
import { suggestPriority } from '../src/lib/analysis.js'

const KEY = 'reliefradar.incidents.v1'
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
const input = {
  type: 'Flood',
  location: ' Nowshera ',
  description: ' Families trapped on rooftops near the Kabul River. ',
  affected: '',
}

beforeEach(() => {
  const values = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
    },
  })
})

afterEach(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage)
  else delete globalThis.localStorage
})

test('builds a classified, timestamped Pending report with optional affected count', () => {
  const before = Date.now()
  const report = buildIncident(input, [])

  assert.equal(report.id, 'RR-1041')
  assert.equal(report.location, 'Nowshera')
  assert.equal(report.description, input.description.trim())
  assert.equal(report.affected, null)
  assert.equal(report.status, 'Pending')
  assert.equal(report.priority, 'Critical')
  assert.ok(Date.parse(report.createdAt) >= before && Date.parse(report.createdAt) <= Date.now())
  assert.equal(report.history[0].at, report.createdAt)
  assert.equal(report.possibleDuplicateOf, null)
  assert.equal(report.duplicateOf, null)
  assert.equal(report.coords.length, 2)
  assert.equal(buildIncident({ ...input, affected: '0' }, []).affected, 0)
  assert.equal(buildIncident({ ...input, affected: '25' }, []).affected, 25)
})

test('assigns distinct references and flags similar reports using existing duplicate logic', () => {
  const first = buildIncident(input, [])
  const second = buildIncident({ ...input, location: 'Nowshera city' }, [first])
  const third = buildIncident({ ...input, type: 'Fire' }, [first, second])

  assert.equal(new Set([first.id, second.id, third.id]).size, 3)
  assert.equal(second.possibleDuplicateOf, first.id)
  assert.equal(third.possibleDuplicateOf, null)
})

test('keeps references unique even when stored IDs contain unusually large numbers', () => {
  const first = buildIncident(input, [])
  const imported = { ...first, id: `RR-${Number.MAX_SAFE_INTEGER}` }
  const second = buildIncident(input, [first, imported])
  const third = buildIncident(input, [first, imported, second])

  assert.equal(new Set([first.id, imported.id, second.id, third.id]).size, 4)
})

for (const raw of [null, '', '{broken', 'null', '{}', '42', '[null, {}]']) {
  test(`recovers missing or malformed storage (${JSON.stringify(raw)}) with demo reports`, () => {
    if (raw !== null) localStorage.setItem(KEY, raw)
    const reports = load()
    assert.equal(reports.length, SAMPLE_REPORTS.length)
    assert.equal(new Set(reports.map((r) => r.id)).size, reports.length)
    assert.ok(reports.some((r) => r.status === 'In Progress'))
    assert.ok(reports.some((r) => r.status === 'Resolved'))
  })
}

test('keeps a deliberately saved empty list empty', () => {
  assert.equal(save([]), true)
  assert.deepEqual(load(), [])
})

test('retains saved reports, reference IDs, and original timestamps without re-seeding', () => {
  const reports = load()
  const created = buildIncident(input, reports)
  const saved = [...reports, created]
  assert.equal(save(saved), true)

  assert.deepEqual(load(), saved)
  assert.deepEqual(load(), saved)
  assert.equal(load().length, SAMPLE_REPORTS.length + 1)
})

test('salvages valid reports and removes corrupt or duplicate records', () => {
  const first = buildIncident(input, [])
  const second = buildIncident({ ...input, location: 'Karachi' }, [first])
  localStorage.setItem(KEY, JSON.stringify([null, {}, first, first, second]))

  assert.deepEqual(load(), [first, second])
})

for (const patch of [
  { type: 'Unknown' },
  { location: ' ' },
  { description: null },
  { createdAt: 'invalid date' },
  { priority: 'Unknown' },
  { status: 'Unknown' },
  { affected: -1 },
  { coords: [100, 200] },
  { reasons: 'invalid' },
  { history: [null] },
  { duplicateOf: {} },
]) {
  test(`rejects a damaged persisted field (${Object.keys(patch)[0]})`, () => {
    const valid = buildIncident(input, [])
    localStorage.setItem(KEY, JSON.stringify([{ ...valid, ...patch }]))
    assert.equal(load().length, SAMPLE_REPORTS.length)
  })
}

test('handles denied storage reads and failed writes without crashing', () => {
  localStorage.getItem = () => { throw new Error('Storage disabled') }
  localStorage.setItem = () => { throw new Error('Storage full') }

  assert.equal(load().length, SAMPLE_REPORTS.length)
  assert.equal(save([buildIncident(input, [])]), false)
})

for (const [description, expected] of [
  ['15 people trapped, immediate rescue needed.', 'Critical'],
  ['Someone is drowning and another person is unconscious.', 'Critical'],
  ['Several families affected by the storm.', 'High'],
  ['Major infrastructure damage at the main bridge.', 'High'],
  ['Three people have serious injuries.', 'High'],
  ['Flood water entered a vacant house.', 'Medium'],
  ['Roads blocked after heavy rain.', 'Medium'],
  ['Residents request assistance after property damage.', 'Medium'],
  ['General information: light rain reported.', 'Low'],
  ['Minor incident: an empty bin tipped over.', 'Low'],
]) {
  test(`suggests ${expected} for ${JSON.stringify(description)}`, () => {
    assert.equal(suggestPriority({ description }).priority, expected)
  })
}

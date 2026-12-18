import { findKnownArea, normalizeLocation } from './locations.js'

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low']
export const STATUSES = ['Pending', 'In Progress', 'Resolved']
export const TYPES = ['Flood', 'Earthquake', 'Fire', 'Other']

// Rule-based keyword lists. Simple and transparent so a coordinator can see *why*.
const RULES = {
  Critical: [
    'trapped', 'stranded', 'buried', 'under rubble', 'collapsed', 'collapse', 'drowning',
    'unconscious', 'not breathing', 'bleeding heavily', 'immediate rescue', 'swept away',
    'missing children', 'child missing', 'cannot escape', 'on the roof', 'rooftop',
    'fire spreading', 'people inside', 'still inside', 'dead', 'death', 'killed',
  ],
  High: [
    'injured', 'injuries', 'rising water', 'water rising', 'evacuate', 'evacuation',
    'elderly', 'pregnant', 'children', 'no food', 'no water', 'no shelter', 'cut off',
    'smoke', 'gas leak', 'cracks', 'landslide', 'hospital', 'medical help', 'urgent',
    'serious injury', 'multiple families', 'several families', 'many families', 'families affected', 'affected families',
    'major damage', 'infrastructure damage', 'bridge destroyed', 'bridge washed away',
  ],
  Medium: [
    'damage', 'damaged', 'road blocked', 'blocked', 'power outage', 'no electricity',
    'flooded street', 'waterlogged', 'livestock', 'crops', 'displaced', 'shortage',
    'flood', 'assistance', 'need help',
  ],
}

const RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 }
const higher = (a, b) => (RANK[a] <= RANK[b] ? a : b)

export function suggestPriority({ description = '', affected }) {
  const text = description.toLowerCase()
  const reasons = []
  let priority = 'Low'

  for (const level of ['Critical', 'High', 'Medium']) {
    const hits = RULES[level].filter((k) => text.includes(k))
    if (hits.length) {
      priority = higher(priority, level)
      reasons.push(`Mentions “${hits.slice(0, 3).join('”, “')}”`)
      break
    }
  }

  const n = Number(affected) || 0
  if (n >= 100) {
    priority = higher(priority, 'High')
    reasons.push(`${n} people affected`)
  } else if (n >= 20) {
    priority = higher(priority, 'Medium')
    reasons.push(`${n} people affected`)
  }

  if (!reasons.length) reasons.push('No urgent keywords found')
  return { priority, reasons }
}

// --- Duplicate detection: same area + same type + similar wording ---

const STOP = new Set(
  'the a an and or in on at of to is are was were for with near our my we they there this that from has have been by it its very'.split(' ')
)

function words(s = '') {
  return new Set(
    s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w))
  )
}

export function similarity(a, b) {
  const A = words(a)
  const B = words(b)
  if (!A.size || !B.size) return 0
  let inter = 0
  A.forEach((w) => B.has(w) && inter++)
  return inter / (A.size + B.size - inter)
}

function sameArea(a, b) {
  const ka = findKnownArea(a)
  const kb = findKnownArea(b)
  if (ka && kb) return ka === kb
  return normalizeLocation(a) === normalizeLocation(b)
}

const WINDOW_MS = 24 * 60 * 60 * 1000

// Returns the earlier incident this report likely repeats, or null.
export function findPossibleDuplicate(report, existing) {
  let best = null
  for (const inc of existing) {
    if (inc.id === report.id || inc.duplicateOf) continue
    if (inc.type !== report.type) continue
    if (!sameArea(inc.location, report.location)) continue
    if (Math.abs(new Date(report.createdAt) - new Date(inc.createdAt)) > WINDOW_MS) continue
    const score = similarity(inc.description, report.description)
    if (score >= 0.15 && (!best || score > best.score)) best = { id: inc.id, score }
  }
  return best
}

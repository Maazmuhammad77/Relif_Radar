// Known areas in Pakistan with approximate coordinates (used to place reports on the map
// without any external geocoding service).
export const LOCATIONS = {
  karachi: [24.8607, 67.0011],
  lahore: [31.5204, 74.3587],
  islamabad: [33.6844, 73.0479],
  rawalpindi: [33.5651, 73.0169],
  peshawar: [34.0151, 71.5249],
  quetta: [30.1798, 66.975],
  multan: [30.1575, 71.5249],
  faisalabad: [31.4504, 73.135],
  hyderabad: [25.396, 68.3578],
  sukkur: [27.7052, 68.8574],
  larkana: [27.5570, 68.2264],
  dadu: [26.7319, 67.775],
  jacobabad: [28.2769, 68.4514],
  nowshera: [34.0153, 71.9747],
  charsadda: [34.1453, 71.7308],
  swat: [35.2227, 72.4258],
  mingora: [34.7717, 72.3600],
  chitral: [35.8518, 71.7864],
  abbottabad: [34.1688, 73.2215],
  mansehra: [34.3302, 73.1968],
  muzaffarabad: [34.3700, 73.4711],
  gilgit: [35.9208, 74.3089],
  skardu: [35.2971, 75.6333],
  'dera ismail khan': [31.8313, 70.9017],
  'dera ghazi khan': [30.0561, 70.6348],
  gwadar: [25.1216, 62.3254],
  turbat: [26.0023, 63.0440],
  sialkot: [32.4945, 74.5229],
  gujranwala: [32.1877, 74.1945],
  bahawalpur: [29.3956, 71.6836],
  'rahim yar khan': [28.4202, 70.2952],
  thatta: [24.7461, 67.9235],
  badin: [24.6559, 68.8370],
  jhelum: [32.9405, 73.7276],
  mardan: [34.1986, 72.0404],
  kohat: [33.5869, 71.4429],
  ziarat: [30.3815, 67.7251],
  lasbela: [26.2271, 66.3127],
}

export const LOCATION_NAMES = Object.keys(LOCATIONS).map(titleCase).sort()

export function titleCase(s) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase())
}

export function normalizeLocation(s = '') {
  return s.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

// Finds a known area inside free text such as "Saddar, Karachi" or "near Nowshera bridge".
export function findKnownArea(text = '') {
  const t = normalizeLocation(text)
  // Longest names first so "dera ismail khan" wins over shorter matches.
  const names = Object.keys(LOCATIONS).sort((a, b) => b.length - a.length)
  return names.find((n) => new RegExp(`\\b${n}\\b`).test(t)) || null
}

export function coordsFor(text) {
  const area = findKnownArea(text)
  if (!area) return null
  const [lat, lng] = LOCATIONS[area]
  // Small, stable offset so several reports in one city don't sit exactly on top of each other.
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 1000
  return [lat + ((h % 40) - 20) / 2000, lng + ((Math.floor(h / 40) % 25) - 12) / 2000]
}

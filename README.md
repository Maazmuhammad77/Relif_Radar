# ReliefRadar — Emergency Reporting & Response (Hackathon MVP)

React + Vite + Tailwind CSS + Lucide + Leaflet/OpenStreetMap. Data lives in localStorage.

The dashboard starts empty and updates from submitted reports. Use the existing **Reset demo data** button to load the sample incidents explicitly; it preserves submitted reports.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static output in dist/ (deploy to Vercel as a Vite project)

## Views
- `#report` — public reporting form (type, location, description, optional people affected) + confirmation
- `#dashboard` — coordinator view: stats, map, filterable incident list, details panel, status updates

## Logic (src/lib)
- `analysis.js` — keyword rules → Critical / High / Medium / Low, plus people-affected bumps; duplicate check = same area + same type + word-overlap similarity within 24h
- `locations.js` — offline lookup of ~40 Pakistani cities for map placement
- `store.js` — localStorage persistence, status changes, duplicate grouping, demo reset
- `src/data/sampleReports.js` — demo reports (Nowshera, Karachi, Quetta, Dadu, Muzaffarabad…)

Priorities are suggestions only; reports are unverified and nothing is dispatched.

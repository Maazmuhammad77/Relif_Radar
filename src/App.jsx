import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import ReportPage from './components/ReportPage.jsx'
import Dashboard from './components/Dashboard.jsx'
import { useIncidents } from './lib/store.js'

const viewFromHash = () => (window.location.hash.replace('#', '') === 'dashboard' ? 'dashboard' : 'report')

export default function App() {
  const [view, setView] = useState(viewFromHash)
  const store = useIncidents()

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = (v) => {
    setView(v)
    window.scrollTo(0, 0)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header view={view} onNavigate={navigate} />
      {view === 'dashboard' ? (
        <Dashboard store={store} />
      ) : (
        <ReportPage
          onSubmit={store.addReport}
          onOpenDashboard={() => {
            window.location.hash = 'dashboard'
            navigate('dashboard')
          }}
        />
      )}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 text-xs text-slate-500 sm:px-6">
          ReliefRadar prototype · Reports are unverified and do not dispatch rescue services · Emergency: Rescue 1122 · Police 15 · Edhi 115
        </div>
      </footer>
    </div>
  )
}

import { Radar, LayoutDashboard, Megaphone } from 'lucide-react'

export default function Header({ view, onNavigate }) {
  const link = (id, label, Icon) => {
    const active = view === id
    return (
      <a
        href={`#${id}`}
        onClick={() => onNavigate(id)}
        aria-current={active ? 'page' : undefined}
        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
          active ? 'bg-[#eef3f9] text-[#2f5d8c]' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        <Icon size={16} aria-hidden />
        {label}
      </a>
    )
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#report" onClick={() => onNavigate('report')} className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#2f5d8c] text-white">
            <Radar size={20} aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">ReliefRadar</span>
        </a>
        <nav className="flex items-center gap-1" aria-label="Main">
          {link('report', 'Report', Megaphone)}
          {link('dashboard', 'Responders', LayoutDashboard)}
        </nav>
      </div>
    </header>
  )
}

import { BookOpenText, CalendarClock, House, LogOut, Menu, Settings, Upload, X } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ROUTES } from '../constants.js'
import { useAuth } from '../context/AuthContext.jsx'

const navigation = [
  { to: ROUTES.dashboard, label: 'Dashboard', icon: House, end: true },
  { to: ROUTES.lectures, label: 'Lectures', icon: BookOpenText },
  { to: ROUTES.revision, label: 'Revision', icon: CalendarClock },
  { to: ROUTES.settings, label: 'Settings', icon: Settings },
]

export function AppShell() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const initials = (user?.name || 'Student').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  function signOut() {
    logout()
    navigate(ROUTES.login, { replace: true })
  }

  function navClass({ isActive }) {
    return `flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-bold transition-colors ${isActive ? 'bg-[#eff4fa] text-denim' : 'text-graphite hover:bg-recessed hover:text-ink'}`
  }

  return (
    <div className="min-h-screen bg-white text-ink md:flex">
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-border bg-white px-4 py-6 md:flex">
        <NavLink to={ROUTES.dashboard} className="mb-10 flex items-center gap-2 px-2 text-[19px] font-extrabold tracking-[-0.04em] text-ink">
          <BookOpenText className="size-5 text-denim" strokeWidth={1.8} aria-hidden="true" /> LectureLoop
        </NavLink>
        <p className="mb-2 px-3 text-xs font-extrabold text-muted">STUDY</p>
        <nav className="grid gap-1" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={navClass} aria-current={location.pathname === to ? 'page' : undefined}>
              <Icon className="size-[18px]" strokeWidth={1.6} aria-hidden="true" />{label}
            </NavLink>
          ))}
          <NavLink to={ROUTES.upload} className="mt-2 flex min-h-10 items-center gap-2 rounded-control bg-denim px-3 text-sm font-bold text-white transition-colors hover:bg-[#244a7a]">
            <Upload className="size-4" aria-hidden="true" />Upload lecture
          </NavLink>
        </nav>
        <div className="mt-auto border-t border-border pt-4">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#eff4fa] text-xs font-extrabold text-denim" aria-hidden="true">{initials}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{user?.name}</span><span className="block truncate text-xs text-muted">{user?.email}</span></span>
          </div>
          <button onClick={signOut} className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-control px-3 text-sm font-semibold text-graphite hover:bg-recessed" type="button">
            <LogOut className="size-4" aria-hidden="true" />Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-border bg-white px-4 sm:px-6 md:hidden">
          <NavLink to={ROUTES.dashboard} className="flex items-center gap-2 text-lg font-extrabold tracking-[-0.04em] text-ink"><BookOpenText className="size-5 text-denim" aria-hidden="true" />LectureLoop</NavLink>
          <button type="button" className="grid size-10 place-items-center rounded-control text-graphite hover:bg-recessed" aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
          {menuOpen && <nav id="mobile-navigation" className="absolute inset-x-0 top-[61px] grid gap-1 border-b border-border bg-white px-4 py-3 shadow-sm" aria-label="Main navigation">
            {navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={navClass} onClick={() => setMenuOpen(false)}><Icon className="size-[18px]" aria-hidden="true" />{label}</NavLink>)}
            <NavLink to={ROUTES.upload} className="mt-1 flex min-h-10 items-center gap-2 rounded-control bg-denim px-3 text-sm font-bold text-white" onClick={() => setMenuOpen(false)}><Upload className="size-4" aria-hidden="true" />Upload lecture</NavLink>
            <button onClick={signOut} className="flex min-h-10 items-center gap-2 rounded-control px-3 text-left text-sm font-semibold text-graphite" type="button"><LogOut className="size-4" aria-hidden="true" />Log out</button>
          </nav>}
        </header>
        <main className="mx-auto w-full max-w-[1120px] px-4 pb-12 pt-7 sm:px-6 sm:pt-9 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

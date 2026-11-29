import { useEffect, useState } from 'react'
import { api, setUnauthorizedHandler } from './api'
import { Badge, NotifyProvider } from './ui'
import Login from './Login'
import Dashboard from './pages/Dashboard'
import Trips from './pages/Trips'
import Divers from './pages/Divers'
import Bookings from './pages/Bookings'

// [id, label, icon]
const NAV = {
  staff: [['dashboard', 'Dashboard', 'grid'], ['trips', 'Trips', 'waves'], ['divers', 'Divers', 'users'], ['bookings', 'Bookings', 'calendar']],
  diver: [['dashboard', 'Dashboard', 'grid'], ['trips', 'Dive trips', 'waves'], ['bookings', 'My bookings', 'calendar']],
}

const ICONS = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  waves: <><path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /><path d="M2 14c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /><path d="M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 14.2c2.6.2 4.5 2.1 4.5 5.3" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
}

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

// Divers see their own certification, so a refused booking makes sense to them.
function MyCertification() {
  const [me, setMe] = useState(null)
  useEffect(() => {
    api.get('divers.php').then((res) => setMe(res.data[0] || null)).catch(() => {})
  }, [])
  if (!me) return null
  return (
    <p className="profile">
      Your certification: <Badge value={me.certification_level} /> · Verification: <Badge value={me.verification_status} />
    </p>
  )
}

function Shell() {
  const [user, setUser] = useState(undefined) // undefined = checking, null = logged out
  const [tab, setTab] = useState('dashboard')
  const [searchText, setSearchText] = useState('') // what is typed in the top search box
  const [tripQuery, setTripQuery] = useState('')   // the search the Trips page starts with
  const [searchKey, setSearchKey] = useState(0)

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    api.get('login.php').then(setUser).catch(() => setUser(null))
  }, [])

  const logout = async () => {
    try { await api.del('login.php') } catch { /* ignore */ }
    setUser(null)
  }

  const goTo = (id) => {
    setTab(id)
    if (id === 'trips') setTripQuery('')
  }

  const search = (e) => {
    e.preventDefault()
    setTripQuery(searchText.trim())
    setSearchKey((k) => k + 1)
    setTab('trips')
  }

  if (user === undefined) return <p className="muted center">Loading…</p>
  if (user === null) return <Login onLogin={(u) => { setTab('dashboard'); setUser(u) }} />

  const nav = NAV[user.role]
  const current = nav.find(([id]) => id === tab) || nav[0]

  return (
    <>
      <header className="topbar">
        <div className="brand"><span aria-hidden="true">🤿</span><strong className="brand-text">SisidLumina</strong></div>
        <form className="search" role="search" onSubmit={search}>
          <input type="search" aria-label="Search dive trips" placeholder="Search dive trips…" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
          <button type="submit" aria-label="Search"><Icon name="search" /></button>
        </form>
        <div className="user">
          <span className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
          <span className="who-text"><strong>{user.name}</strong><Badge value={user.role} /></span>
          <button onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="layout">
        <nav className="sidebar" aria-label="Sections">
          {nav.map(([id, label, icon]) => (
            <button key={id} className={`nav-item ${current[0] === id ? 'active' : ''}`} onClick={() => goTo(id)}>
              <Icon name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <main className="content">
          <div className="page-head">
            <div>
              <h1>{current[1]}</h1>
              <div className="sub">{user.role === 'staff' ? 'STAFF PANEL' : 'DIVER PANEL'}</div>
            </div>
            <div className="crumbs">Home / {current[1]}</div>
          </div>

          {user.role === 'diver' && current[0] !== 'dashboard' && <MyCertification />}
          {current[0] === 'dashboard' && <Dashboard />}
          {current[0] === 'trips' && <Trips key={searchKey} user={user} initialQ={tripQuery} />}
          {current[0] === 'divers' && user.role === 'staff' && <Divers />}
          {current[0] === 'bookings' && <Bookings user={user} />}
        </main>
      </div>
    </>
  )
}

export default function App() {
  return (
    <NotifyProvider>
      <Shell />
    </NotifyProvider>
  )
}

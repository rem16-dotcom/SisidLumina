import { useEffect, useState } from 'react'
import { api, setUnauthorizedHandler } from './api'
import { Badge, NotifyProvider } from './ui'
import Login from './Login'
import Trips from './pages/Trips'
import Divers from './pages/Divers'
import Bookings from './pages/Bookings'

const TABS = {
  staff: [['trips', 'Trips'], ['divers', 'Divers'], ['bookings', 'Bookings']],
  diver: [['trips', 'Dive trips'], ['bookings', 'My bookings']],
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
  const [tab, setTab] = useState('trips')

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    api.get('login.php').then(setUser).catch(() => setUser(null))
  }, [])

  const logout = async () => {
    try { await api.del('login.php') } catch { /* ignore */ }
    setUser(null)
  }

  if (user === undefined) return <p className="muted center">Loading…</p>
  if (user === null) return <Login onLogin={(u) => { setTab('trips'); setUser(u) }} />

  return (
    <>
      <header className="topbar">
        <strong>🤿 SisidLumina</strong>
        <span className="who">{user.name} <Badge value={user.role} /></span>
        <button onClick={logout}>Log out</button>
      </header>
      <nav className="tabs" aria-label="Sections">
        {TABS[user.role].map(([id, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <main className="page">
        {user.role === 'diver' && <MyCertification />}
        {tab === 'trips' && <Trips user={user} />}
        {tab === 'divers' && user.role === 'staff' && <Divers />}
        {tab === 'bookings' && <Bookings user={user} />}
      </main>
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

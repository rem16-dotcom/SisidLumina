import { useState } from 'react'
import { api } from './api'

// Sample accounts from database.sql (all use password123). Delete this list before the final demo if you want.
const DEMO = [
  ['Staff', 'staff@sisidlumina.test'],
  ['Ana: open water, verified', 'ana@sisidlumina.test'],
  ['Ben: advanced, verified', 'ben@sisidlumina.test'],
  ['Carlo: advanced, NOT verified', 'carlo@sisidlumina.test'],
  ['Dana: rescue, verified', 'dana@sisidlumina.test'],
]

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onLogin(await api.post('login.php', { email, password }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <h1>🤿 SisidLumina</h1>
      <p className="muted">Dive center bookings</p>
      <form className="form" onSubmit={submit}>
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <details className="demo">
        <summary>Sample accounts (password: password123)</summary>
        <ul>
          {DEMO.map(([label, mail]) => (
            <li key={mail}>
              <button type="button" className="link" onClick={() => { setEmail(mail); setPassword('password123') }}>{label}</button>
            </li>
          ))}
        </ul>
      </details>
    </main>
  )
}

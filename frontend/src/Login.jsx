import { useState } from 'react'
import { api } from './api'

// Sample accounts from database.sql (all use password123). Delete this list before the final demo if you want.
const DEMO = [
  ['Rem Ucat: staff', 'rem@sisidlumina.test'],
  ['Noreen Julia: open water, verified', 'norjul@sisidlumina.test'],
  ['Michael Partidas: advanced, verified', 'michael@sisidlumina.test'],
  ['Mico Daroy: advanced, NOT verified', 'mico@sisidlumina.test'],
  ['Niel Vince: rescue, verified', 'niel@sisidlumina.test'],
  ['Christian Partidas: advanced, verified', 'christian@sisidlumina.test'],
]

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [level, setLevel] = useState('open_water')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const registering = mode === 'register'

  const switchMode = () => {
    setMode(registering ? 'login' : 'register')
    setError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (registering && password !== confirm) {
      setError('The two passwords do not match')
      return
    }
    setBusy(true)
    try {
      const user = registering
        ? await api.post('register.php', { full_name: fullName, email, password, certification_level: level })
        : await api.post('login.php', { email, password })
      onLogin(user)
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
        <h2>{registering ? 'Create a diver account' : 'Sign in'}</h2>

        {registering && (
          <label>Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} autoComplete="name" />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label>Password{registering && ' (8 to 72 characters)'}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={registering ? 8 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} />
        </label>
        {registering && (
          <>
            <label>Confirm password
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
            </label>
            <label>Your certification level
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="open_water">open water</option>
                <option value="advanced">advanced</option>
                <option value="rescue">rescue</option>
              </select>
            </label>
            <p className="muted">Dive staff will verify your certification card. You can book trips after that.</p>
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
        </button>
        <button type="button" className="link" onClick={switchMode}>
          {registering ? 'Already have an account? Sign in' : 'No account yet? Create one'}
        </button>
      </form>

      {!registering && (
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
      )}
    </main>
  )
}

import { useState } from 'react'
import { api } from '../api'
import { usePaged } from '../hooks'
import { Badge, FilterBar, Pager, useNotify } from '../ui'

const LEVELS = ['open_water', 'advanced', 'rescue']
const VERIFICATION = ['pending', 'verified', 'rejected']
const BLANK = { full_name: '', email: '', password: '', certification_level: 'open_water', verification_status: 'pending' }

function DiverForm({ initial, isNew, onSave, onCancel }) {
  const [v, setV] = useState(initial)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <form className="form card" onSubmit={(e) => { e.preventDefault(); onSave(v) }}>
      <label>Full name<input value={v.full_name} onChange={set('full_name')} required maxLength={100} /></label>
      {isNew && (
        <>
          <label>Email<input type="email" value={v.email} onChange={set('email')} required /></label>
          <label>Password (at least 8 characters)<input type="password" minLength={8} value={v.password} onChange={set('password')} required /></label>
        </>
      )}
      <div className="row">
        <label>Certification level
          <select value={v.certification_level} onChange={set('certification_level')}>
            {LEVELS.map((l) => <option key={l} value={l}>{l.replace('_', ' ')}</option>)}
          </select>
        </label>
        <label>Verification
          <select value={v.verification_status} onChange={set('verification_status')}>
            {VERIFICATION.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <div className="form-actions">
        <button className="primary" type="submit">Save diver</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function Divers() {
  const notify = useNotify()
  const [filters, setFilters] = useState({})
  const list = usePaged('divers.php', filters)
  const [editing, setEditing] = useState(null) // null | 'new' | diver id

  const run = async (action, okMessage) => {
    try {
      await action()
      notify(okMessage)
      setEditing(null)
      list.reload()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const save = (v) => {
    if (editing === 'new') {
      return run(() => api.post('divers.php', v), 'Diver added')
    }
    return run(
      () => api.put('divers.php', editing, {
        full_name: v.full_name, certification_level: v.certification_level, verification_status: v.verification_status,
      }),
      'Diver updated',
    )
  }

  const setVerification = (d, status) =>
    run(() => api.put('divers.php', d.id, { verification_status: status }), `${d.full_name}: ${status}`)

  const remove = (d) => {
    if (!window.confirm(`Delete ${d.full_name}, their login and their bookings?`)) return
    run(() => api.del('divers.php', d.id), 'Diver deleted')
  }

  return (
    <section>
      <div className="section-head">
        <h2>Divers</h2>
        {editing !== 'new' && <button className="primary" onClick={() => setEditing('new')}>+ Add diver</button>}
      </div>

      <FilterBar
        onApply={setFilters}
        fields={[
          { name: 'q', label: 'Search name or email' },
          { name: 'verification_status', label: 'Verification', type: 'select', options: VERIFICATION },
          { name: 'certification_level', label: 'Level', type: 'select', options: LEVELS },
        ]}
      />

      {editing === 'new' && <DiverForm isNew initial={BLANK} onSave={save} onCancel={() => setEditing(null)} />}

      {list.loading && <p className="muted">Loading…</p>}
      {!list.loading && list.rows.length === 0 && <p className="muted">No divers found.</p>}

      <ul className="cards">
        {list.rows.map((d) =>
          editing === d.id ? (
            <li key={d.id}><DiverForm initial={d} onSave={save} onCancel={() => setEditing(null)} /></li>
          ) : (
            <li key={d.id} className="card">
              <div className="card-main">
                <h3>{d.full_name}</h3>
                <p className="muted">{d.email}</p>
                <p><Badge value={d.certification_level} /> <Badge value={d.verification_status} /></p>
              </div>
              <div className="card-actions">
                {d.verification_status !== 'verified' && <button className="primary" onClick={() => setVerification(d, 'verified')}>Verify</button>}
                {d.verification_status === 'verified' && <button onClick={() => setVerification(d, 'pending')}>Unverify</button>}
                <button onClick={() => setEditing(d.id)}>Edit</button>
                <button className="danger" onClick={() => remove(d)}>Delete</button>
              </div>
            </li>
          ),
        )}
      </ul>

      <Pager page={list.page} totalPages={list.totalPages} total={list.total} onPage={list.setPage} />
    </section>
  )
}

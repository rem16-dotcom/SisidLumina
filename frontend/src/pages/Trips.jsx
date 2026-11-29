import { useState } from 'react'
import { api } from '../api'
import { usePaged } from '../hooks'
import { Badge, FilterBar, Pager, useNotify } from '../ui'

const LEVELS = ['open_water', 'advanced', 'rescue']
const STATUSES = ['open', 'cancelled', 'completed']
const BLANK = { site: '', depth_m: '', boat_capacity: '', required_level: 'open_water', trip_date: '', status: 'open' }

function TripForm({ initial, onSave, onCancel }) {
  const [v, setV] = useState(initial)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <form className="form card" onSubmit={(e) => { e.preventDefault(); onSave(v) }}>
      <label>Dive site<input value={v.site} onChange={set('site')} required maxLength={120} /></label>
      <div className="row">
        <label>Depth (m)<input type="number" min="1" max="100" value={v.depth_m} onChange={set('depth_m')} required /></label>
        <label>Boat capacity<input type="number" min="1" max="100" value={v.boat_capacity} onChange={set('boat_capacity')} required /></label>
      </div>
      <div className="row">
        <label>Required level
          <select value={v.required_level} onChange={set('required_level')}>
            {LEVELS.map((l) => <option key={l} value={l}>{l.replace('_', ' ')}</option>)}
          </select>
        </label>
        <label>Status
          <select value={v.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <label>Date<input type="date" value={v.trip_date} onChange={set('trip_date')} required /></label>
      <div className="form-actions">
        <button className="primary" type="submit">Save trip</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function Trips({ user, initialQ = '' }) {
  const isStaff = user.role === 'staff'
  const notify = useNotify()
  const [filters, setFilters] = useState(initialQ ? { q: initialQ } : {})
  const list = usePaged('dive_trips.php', filters)
  const [editing, setEditing] = useState(null) // null | 'new' | trip id

  // The Book button is always clickable on purpose: PHP decides, and the reason is shown.
  const book = async (trip) => {
    try {
      await api.post('bookings.php', { trip_id: trip.id })
      notify(`Booked: ${trip.site}`)
      list.reload()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const save = async (v) => {
    const body = {
      site: v.site, depth_m: Number(v.depth_m), boat_capacity: Number(v.boat_capacity),
      required_level: v.required_level, trip_date: v.trip_date, status: v.status,
    }
    try {
      if (editing === 'new') await api.post('dive_trips.php', body)
      else await api.put('dive_trips.php', editing, body)
      notify('Trip saved')
      setEditing(null)
      list.reload()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const remove = async (trip) => {
    if (!window.confirm(`Delete "${trip.site}" and its bookings?`)) return
    try {
      await api.del('dive_trips.php', trip.id)
      notify('Trip deleted')
      list.reload()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <section>
      <div className="section-head">
        {isStaff && editing !== 'new' && <button className="primary" onClick={() => setEditing('new')}>+ Add trip</button>}
      </div>

      <FilterBar
        onApply={setFilters}
        initial={{ q: initialQ }}
        fields={[
          { name: 'q', label: 'Search site' },
          { name: 'status', label: 'Status', type: 'select', options: STATUSES },
          { name: 'required_level', label: 'Level', type: 'select', options: LEVELS },
        ]}
      />

      {editing === 'new' && <TripForm initial={BLANK} onSave={save} onCancel={() => setEditing(null)} />}

      {list.loading && <p className="muted">Loading…</p>}
      {!list.loading && list.rows.length === 0 && <p className="muted">No trips found.</p>}

      <ul className="cards">
        {list.rows.map((t) =>
          editing === t.id ? (
            <li key={t.id}><TripForm initial={t} onSave={save} onCancel={() => setEditing(null)} /></li>
          ) : (
            <li key={t.id} className="card">
              <div className="card-main">
                <h3>{t.site}</h3>
                <p className="muted">{t.trip_date} · {t.depth_m} m deep</p>
                <p>
                  <Badge value={t.required_level} /> <Badge value={t.status} />{' '}
                  <span className={t.seats_left === 0 ? 'seats full' : 'seats'}>{t.seats_left} of {t.boat_capacity} seats left</span>
                </p>
              </div>
              <div className="card-actions">
                {isStaff ? (
                  <>
                    <button onClick={() => setEditing(t.id)}>Edit</button>
                    <button className="danger" onClick={() => remove(t)}>Delete</button>
                  </>
                ) : (
                  <button className="primary" onClick={() => book(t)}>Book</button>
                )}
              </div>
            </li>
          ),
        )}
      </ul>

      <Pager page={list.page} totalPages={list.totalPages} total={list.total} onPage={list.setPage} />
    </section>
  )
}

import { useState } from 'react'
import { api } from '../api'
import { usePaged } from '../hooks'
import { Badge, FilterBar, Pager, useNotify } from '../ui'

export default function Bookings({ user }) {
  const isStaff = user.role === 'staff'
  const notify = useNotify()
  const [filters, setFilters] = useState({})
  const list = usePaged('bookings.php', filters)

  const run = async (action, okMessage) => {
    try {
      await action()
      notify(okMessage)
      list.reload()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const change = (b, status) =>
    run(() => api.put('bookings.php', b.id, { status }), status === 'cancelled' ? 'Booking cancelled' : 'Booking confirmed')

  const remove = (b) => {
    if (!window.confirm('Delete this booking record?')) return
    run(() => api.del('bookings.php', b.id), 'Booking deleted')
  }

  return (
    <section>
      <div className="section-head"><h2>{isStaff ? 'All bookings' : 'My bookings'}</h2></div>

      <FilterBar
        onApply={setFilters}
        fields={[
          { name: 'q', label: isStaff ? 'Search diver or site' : 'Search site' },
          { name: 'status', label: 'Status', type: 'select', options: ['confirmed', 'cancelled'] },
        ]}
      />

      {list.loading && <p className="muted">Loading…</p>}
      {!list.loading && list.rows.length === 0 && <p className="muted">No bookings found.</p>}

      <ul className="cards">
        {list.rows.map((b) => (
          <li key={b.id} className="card">
            <div className="card-main">
              <h3>{b.site}</h3>
              <p className="muted">{b.trip_date}{isStaff ? ` · ${b.diver_name}` : ''}</p>
              <p><Badge value={b.status} /></p>
            </div>
            <div className="card-actions">
              {b.status === 'confirmed' && <button onClick={() => change(b, 'cancelled')}>Cancel</button>}
              {isStaff && b.status === 'cancelled' && <button onClick={() => change(b, 'confirmed')}>Confirm</button>}
              {isStaff && <button className="danger" onClick={() => remove(b)}>Delete</button>}
            </div>
          </li>
        ))}
      </ul>

      <Pager page={list.page} totalPages={list.totalPages} total={list.total} onPage={list.setPage} />
    </section>
  )
}

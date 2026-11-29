import { useEffect, useState } from 'react'
import { api } from '../api'
import { useNotify } from '../ui'
import { BarChart, DonutChart, Wave } from '../charts'

const TONES = ['purple', 'pink', 'yellow', 'cyan']

export default function Dashboard() {
  const notify = useNotify()
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get('stats.php').then(setData).catch((err) => notify(err.message, 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!data) return <p className="muted">Loading…</p>

  return (
    <section>
      <div className="stat-grid">
        {data.cards.map((c, i) => (
          <div key={c.key} className={`stat ${TONES[i % TONES.length]}`}>
            <Wave variant={i} />
            <div className="stat-label">{c.label}</div>
            <div className="stat-value">{c.value}</div>
            <div className="stat-sub">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className="chart-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Seats by trip</h3>
            <span className="muted">{data.seats.taken} / {data.seats.capacity} seats taken</span>
          </div>
          <BarChart items={data.seats.trips} />
        </div>
        <div className="panel">
          <div className="panel-head"><h3>{data.donut.title}</h3></div>
          <DonutChart segments={data.donut.segments} totalLabel={data.donut.total_label} />
        </div>
      </div>
    </section>
  )
}

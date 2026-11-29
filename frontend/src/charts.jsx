// Small charts drawn with plain SVG (no chart library needed).

const WAVES = [
  'M4 32 C14 -2 26 -2 34 30 S54 62 66 28 S86 -4 98 28 S112 42 118 26',
  'M4 38 C10 20 18 10 26 24 S40 46 48 26 S60 -2 74 20 S92 42 100 22 S112 6 118 20',
  'M4 26 C14 -4 24 -4 34 24 S50 56 62 24 S80 -2 92 22 S108 34 118 24',
  'M4 34 C16 34 20 6 30 14 S42 44 54 30 S66 8 76 8 S90 34 102 24 S112 18 118 22',
]

// The white squiggle on top of each coloured card
export function Wave({ variant = 0 }) {
  return (
    <svg className="wave" viewBox="0 0 122 56" fill="none" aria-hidden="true">
      <path d={WAVES[variant % WAVES.length]} stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

const shortName = (s) => (s.length > 14 ? `${s.slice(0, 13)}…` : s)
const shortDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

// Two bars for every trip: seats taken (blue) and seats left (pink)
export function BarChart({ items }) {
  if (!items.length) return <p className="muted">No open trips yet.</p>

  const W = Math.max(520, items.length * 90)
  const H = 260
  const padL = 34, padT = 12, padB = 46
  const plotH = H - padT - padB
  const max = Math.max(1, ...items.map((i) => i.capacity))
  const groupW = (W - padL) / items.length
  const barW = Math.min(22, groupW / 3)
  const barH = (v) => (v / max) * plotH
  const ticks = [...new Set([0, Math.ceil(max / 2), max])]

  return (
    <>
      <div className="chart-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: W, height: 'auto' }} role="img"
          aria-label="Seats taken and seats left for each open trip">
          {ticks.map((t) => {
            const y = padT + plotH - barH(t)
            return (
              <g key={t}>
                <line x1={padL} x2={W} y1={y} y2={y} stroke="#ece8f8" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#7a7894">{t}</text>
              </g>
            )
          })}
          {items.map((it, i) => {
            const cx = padL + groupW * i + groupW / 2
            return (
              <g key={`${it.site}-${i}`}>
                <rect x={cx - barW - 2} y={padT + plotH - barH(it.taken)} width={barW} height={barH(it.taken)} rx="6" fill="#4c6ef5" />
                <rect x={cx + 2} y={padT + plotH - barH(it.left)} width={barW} height={barH(it.left)} rx="6" fill="#f783ac" />
                <text x={cx} y={H - padB + 18} textAnchor="middle" fontSize="11" fill="#1f1b3a">{shortName(it.site)}</text>
                <text x={cx} y={H - padB + 33} textAnchor="middle" fontSize="10" fill="#7a7894">{shortDate(it.date)}</text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="legend">
        <span><i style={{ background: '#4c6ef5' }} />Seats taken</span>
        <span><i style={{ background: '#f783ac' }} />Free seats</span>
      </div>
    </>
  )
}

const COLORS = ['#7a3fd8', '#4dabf7', '#f9c74f', '#f783ac']

// Ring chart with the total in the middle
export function DonutChart({ segments, totalLabel }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const R = 70
  const C = 2 * Math.PI * R
  let offset = 0

  return (
    <>
      <svg className="donut" viewBox="0 0 200 200" role="img" aria-label={`${totalLabel}: ${total}`}>
        <circle cx="100" cy="100" r={R} fill="none" stroke="#eee9fb" strokeWidth="22" />
        {total > 0 && segments.map((s, i) => {
          const len = (s.value / total) * C
          const circle = (
            <circle key={s.label} cx="100" cy="100" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="22"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 100 100)" />
          )
          offset += len
          return circle
        })}
        <text x="100" y="102" textAnchor="middle" fontSize="32" fontWeight="700" fill="#1f1b3a">{total}</text>
        <text x="100" y="124" textAnchor="middle" fontSize="13" fill="#7a7894">{totalLabel}</text>
      </svg>
      <ul className="donut-legend">
        {segments.map((s, i) => (
          <li key={s.label}><i style={{ background: COLORS[i % COLORS.length] }} />{s.label}<strong>{s.value}</strong></li>
        ))}
      </ul>
    </>
  )
}

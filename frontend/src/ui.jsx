import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export const pretty = (value) => String(value).replace(/_/g, ' ')

// ---- Messages (success / error) shown at the bottom of the screen ----
const NotifyContext = createContext(() => {})
export const useNotify = () => useContext(NotifyContext)

export function NotifyProvider({ children }) {
  const [note, setNote] = useState(null)
  const notify = useCallback((text, type = 'ok') => setNote({ text, type, id: Date.now() }), [])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(null), 7000)
    return () => clearTimeout(timer)
  }, [note])

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      {note && (
        <div className={`toast ${note.type}`} role={note.type === 'error' ? 'alert' : 'status'} onClick={() => setNote(null)}>
          {note.text}
        </div>
      )}
    </NotifyContext.Provider>
  )
}

export const Badge = ({ value }) => <span className={`badge ${value}`}>{pretty(value)}</span>

// ---- Search box + dropdown filters. Selects apply at once, text applies on Enter / Search ----
export function FilterBar({ fields, onApply, initial = {} }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? ''])))

  const change = (name, value, applyNow) => {
    const next = { ...draft, [name]: value }
    setDraft(next)
    if (applyNow) onApply(next)
  }

  return (
    <form className="filters" onSubmit={(e) => { e.preventDefault(); onApply(draft) }}>
      {fields.map((f) =>
        f.type === 'select' ? (
          <select key={f.name} aria-label={f.label} value={draft[f.name]} onChange={(e) => change(f.name, e.target.value, true)}>
            <option value="">{f.label}: all</option>
            {f.options.map((o) => <option key={o} value={o}>{pretty(o)}</option>)}
          </select>
        ) : (
          <input key={f.name} type="search" aria-label={f.label} placeholder={f.label} value={draft[f.name]} onChange={(e) => change(f.name, e.target.value, false)} />
        ),
      )}
      <button type="submit">Search</button>
    </form>
  )
}

// ---- Previous / Next (only shown when there is more than one page) ----
export function Pager({ page, totalPages, total, onPage }) {
  if (totalPages <= 1) return null
  return (
    <nav className="pager" aria-label="Pages">
      <button onClick={() => onPage(page - 1)} disabled={page <= 1}>Previous</button>
      <span>Page {page} of {totalPages} ({total} records)</span>
      <button onClick={() => onPage(page + 1)} disabled={page >= totalPages}>Next</button>
    </nav>
  )
}

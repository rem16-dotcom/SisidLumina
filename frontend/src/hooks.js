import { useEffect, useState } from 'react'
import { api } from './api'
import { useNotify } from './ui'

// Loads one page of a list endpoint. Re-loads when the filters or the page change.
export function usePaged(file, filters) {
  const notify = useNotify()
  const [page, setPage] = useState(1)
  const [tick, setTick] = useState(0)
  const [state, setState] = useState({ rows: [], total: 0, totalPages: 1, loading: true })
  const key = JSON.stringify(filters)

  useEffect(() => { setPage(1) }, [key])

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true }))
    api.get(file, { ...filters, page })
      .then((res) => {
        if (!cancelled) setState({ rows: res.data, total: res.total, totalPages: res.total_pages, loading: false })
      })
      .catch((err) => {
        if (cancelled) return
        setState((s) => ({ ...s, loading: false }))
        notify(err.message, 'error')
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, key, page, tick])

  return { ...state, page, setPage, reload: () => setTick((t) => t + 1) }
}

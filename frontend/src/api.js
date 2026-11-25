// One place for every call to the PHP API.
// '/api' works in development (Vite proxy, see vite.config.js) and on the live site.
const BASE = import.meta.env.VITE_API_BASE || '/api'

export class ApiError extends Error {
  constructor(message, status, rule) {
    super(message)
    this.status = status
    this.rule = rule // e.g. 'boat_full', 'level_too_low' (sent by the PHP rules)
  }
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

async function request(method, file, { id, params, body } = {}) {
  const query = new URLSearchParams()
  if (id) query.set('id', id)
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== '' && v != null) query.set(k, v)
  })
  const qs = query.toString() ? `?${query}` : ''

  let res
  try {
    res = await fetch(`${BASE}/${file}${qs}`, {
      method,
      credentials: 'include', // send the login session cookie
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is XAMPP (Apache and MySQL) running?', 0)
  }

  let data = null
  try { data = await res.json() } catch { /* the response was not JSON */ }

  if (!res.ok) {
    if (res.status === 401 && file !== 'login.php') onUnauthorized() // session ended
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.rule)
  }
  return data
}

export const api = {
  get: (file, params) => request('GET', file, { params }),
  post: (file, body) => request('POST', file, { body }),
  put: (file, id, body) => request('PUT', file, { id, body }),
  del: (file, id) => request('DELETE', file, { id }),
}

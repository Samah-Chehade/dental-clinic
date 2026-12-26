// Talks to the Express server. The server address comes from the .env file:
//   VITE_API_URL=http://localhost:5000/api
// When it is not set (like the published demo), the website works in the browser only.
export const API_URL = import.meta.env.VITE_API_URL || ''
export const useServer = !!API_URL

const TKEY = 'dental-clinic-token'
export function getToken() {
  try { return sessionStorage.getItem(TKEY) || localStorage.getItem(TKEY) } catch { return null }
}
export function setToken(token, remember) {
  try {
    sessionStorage.removeItem(TKEY); localStorage.removeItem(TKEY)
    if (token) (remember ? localStorage : sessionStorage).setItem(TKEY, token)
  } catch { /* storage blocked */ }
}

// POST / GET helper. Throws an Error with the server's message when something fails.
export async function api(path, { method = 'GET', body } = {}) {
  let res
  try {
    const token = getToken()
    res = await fetch(API_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Is it running? (npm run dev in the backend folder)')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong')
    Object.assign(err, data)
    throw err
  }
  return data
}

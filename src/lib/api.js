// API client for the Orchidia backend. Handles tokens and refreshes them once on 401.

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1'

export class ApiError extends Error {
  status
  code
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

const STORAGE_KEY = 'orchidia.session'

let session = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
})()

const listeners = new Set()

export function getSession() {
  return session
}

export function setSession(s) {
  session = s
  try {
    if (s) localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage unavailable: keep the session in memory only */
  }
  listeners.forEach((fn) => fn(s))
}

export function onSessionChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

async function raw(method, path, body, token) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let res
  try {
    res = await fetch(API_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network', 'Network error')
  }
  if (res.status === 204) return undefined
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = data.error
    throw new ApiError(res.status, err?.code ?? 'unknown', err?.message ?? res.statusText)
  }
  return data
}

// Only one refresh at a time, so parallel 401s don't burn the rotated token.
let refreshing = null

async function refreshSession() {
  if (!session) return null
  refreshing ??= raw('POST', '/auth/refresh', { refresh_token: session.refresh_token })
    .then((s) => {
      setSession(s)
      return s
    })
    .catch(() => {
      setSession(null)
      return null
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

export async function api(method, path, body) {
  try {
    return await raw(method, path, body, session?.access_token)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && session) {
      const s = await refreshSession()
      if (s) return raw(method, path, body, s.access_token)
    }
    throw e
  }
}

export async function staffLogin(username, password) {
  const s = await raw('POST', '/auth/staff/login', { username, password })
  setSession(s)
  return s
}

export async function logout() {
  const s = session
  setSession(null)
  if (s) await raw('POST', '/auth/logout', { refresh_token: s.refresh_token }).catch(() => {})
}

// Fetches a file (CSV, document) with the session token and returns a Blob.
export async function apiBlob(path) {
  const go = (token) => fetch(API_URL + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  let res = await go(session?.access_token)
  if (res.status === 401 && session) {
    const s = await refreshSession()
    if (s) res = await go(s.access_token)
  }
  if (!res.ok) throw new ApiError(res.status, 'unknown', res.statusText)
  return res.blob()
}

// Uploads a file as multipart form data.
export async function apiUpload(path, file) {
  const send = (token) => {
    const body = new FormData()
    body.append('file', file)
    return fetch(API_URL + path, { method: 'POST', body, headers: token ? { Authorization: `Bearer ${token}` } : {} })
  }
  let res = await send(session?.access_token)
  if (res.status === 401 && session) {
    const s = await refreshSession()
    if (s) res = await send(s.access_token)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error?.code ?? 'unknown', data.error?.message ?? res.statusText)
  return data
}

export async function download(path, fileName) {
  const blob = await apiBlob(path)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export async function openFile(path) {
  const blob = await apiBlob(path)
  window.open(URL.createObjectURL(blob), '_blank', 'noopener')
}

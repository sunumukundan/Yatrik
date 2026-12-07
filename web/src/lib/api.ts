/**
 * The single place where the dashboard talks to the backend.
 *
 * Two things here are not boilerplate:
 *
 * 1. **Refresh on 401.** The access token lives 30 minutes. The README is explicit
 *    that a missing or invalid token answers 401 and never 403, and that a 401 is
 *    the signal to refresh. So every failed request is retried once against
 *    /auth/refresh, with the original request replayed afterwards.
 *
 * 2. **One refresh at a time.** If six screens fire six requests at once and the
 *    token has just expired, six refreshes would race and five would fail — the
 *    refresh token rotates on every use, so the losers would log the user out.
 *    `refreshInFlight` makes every caller await the same refresh promise.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

const ACCESS_KEY = 'yatrik.accessToken'
const REFRESH_KEY = 'yatrik.refreshToken'

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access)
    localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

/** Thrown for any non-2xx response. Carries the status and the server's message. */
export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, message: string, body?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }

  /** True when the caller should be sent back to the login screen. */
  get isUnauthorized() {
    return this.status === 401
  }
}

/**
 * The error body every service returns: {timestamp, error}.
 * Field-level validation failures also arrive as a plain string in `error`.
 */
function errorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'error' in body) {
    const e = (body as { error: unknown }).error
    if (typeof e === 'string' && e.trim()) return e
  }
  return fallback
}

type Listener = () => void
const unauthorizedListeners = new Set<Listener>()

/** Registers a callback fired when the session is unrecoverable (logout). */
export function onUnauthorized(fn: Listener): () => void {
  unauthorizedListeners.add(fn)
  return () => unauthorizedListeners.delete(fn)
}

function fireUnauthorized() {
  tokens.clear()
  unauthorizedListeners.forEach((fn) => fn())
}

let refreshInFlight: Promise<boolean> | null = null

/**
 * Rotates the refresh token. Returns false when the session is over.
 * Concurrent callers share one in-flight refresh.
 */
async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight

  refreshInFlight = (async () => {
    const refreshToken = tokens.refresh
    if (!refreshToken) return false

    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (!res.ok) {
        // A rotated-out or revoked refresh token: the session is genuinely over.
        fireUnauthorized()
        return false
      }
      const data = (await res.json()) as { accessToken: string; refreshToken: string }
      tokens.set(data.accessToken, data.refreshToken)
      return true
    } catch {
      // The network is down, not the session. Do NOT log the user out for this —
      // a train entering a tunnel should not sign them out of the dashboard.
      return false
    } finally {
      refreshInFlight = null
    }
  })()

  return refreshInFlight
}

interface RequestOptions {
  method?: string
  body?: unknown
  query?: Record<string, string | number | boolean | undefined | null>
  /** Set for the auth calls themselves, which must not trigger a refresh. */
  anonymous?: boolean
  signal?: AbortSignal
  /** Custom headers to include in the request */
  headers?: Record<string, string>
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${BASE_URL}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

async function rawFetch(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {}
  const token = tokens.access
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  // Merge custom headers
  if (opts.headers) {
    Object.assign(headers, opts.headers)
  }

  try {
    return await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    })
  } catch (err) {
    // Network error (offline, CORS, DNS, etc.) - wrap in ApiError so callers handle it uniformly
    if (err instanceof TypeError && err.message.includes('Failed to fetch')) {
      throw new ApiError(0, 'Network request failed. Check your connection.', { cause: err })
    }
    throw err
  }
}

/**
 * Issues one request, refreshing the session and replaying it once if the token
 * turned out to be expired.
 */
export async function apiFetch<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await rawFetch(path, opts)

  if (res.status === 401 && !opts.anonymous) {
    const refreshed = await refreshSession()
    if (refreshed) {
      res = await rawFetch(path, opts)
    }
  }

  if (res.status === 204) return undefined as T

  const text = await res.text()
  const body = text ? safeJson(text) : null

  if (!res.ok) {
    if (res.status === 401) fireUnauthorized()
    throw new ApiError(res.status, errorMessage(body, `Request failed (${res.status})`), body)
  }

  return body as T
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export const api = {
  get: <T>(path: string, query?: RequestOptions['query']) => apiFetch<T>(path, { method: 'GET', query }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiFetch<T>(path, { ...opts, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiFetch<T>(path, { ...opts, method: 'PUT', body }),
  del: <T>(path: string, opts?: RequestOptions) => apiFetch<T>(path, { ...opts, method: 'DELETE' }),
}

/**
 * Builds a query string for a date range. The reports default to the current month
 * when the params are absent, so we only send what the user actually picked.
 */
export function dateRange(from?: string, to?: string): Record<string, string | undefined> {
  return { from: from || undefined, to: to || undefined }
}

/** The first day of the current month, as YYYY-MM-DD. */
export function startOfMonth(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}-01`
}

/** Today, as YYYY-MM-DD. */
export function today(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

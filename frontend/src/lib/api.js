// Central API client. All calls target ${VITE_API_URL} and match the backend
// contract exactly. Auth-bearing requests pass credentials so the session
// cookie travels with them.

export const API_BASE =
  (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '')

async function parseBody(res) {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { _raw: text }
  }
}

/**
 * GET /api/health
 * -> { status, providers: [{ name, label, configured, priority, endpoint, models }] }
 */
export async function getHealth() {
  const res = await fetch(`${API_BASE}/api/health`)
  const data = await parseBody(res)
  if (!res.ok) {
    throw new Error(data.error || `Health check failed (HTTP ${res.status})`)
  }
  return data
}

/**
 * POST /api/generate
 * body: { prompt, speed, premium?, context: { html, css, js } }
 * -> { success, provider, model, message, code: { html|null, css|null, js|null }, usage }
 * failure: { success: false, error } with HTTP 400 / 502
 */
export async function generate({ prompt, speed, premium, context }) {
  const res = await fetch(`${API_BASE}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ prompt, speed, premium, context }),
  })
  const data = await parseBody(res)
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Generation failed (HTTP ${res.status})`)
  }
  return data
}

/**
 * GET /api/auth/user
 * -> { authenticated, user: { login, name, avatar_url } | null }
 */
export async function getUser() {
  const res = await fetch(`${API_BASE}/api/auth/user`, {
    credentials: 'include',
  })
  const data = await parseBody(res)
  if (!res.ok) {
    throw new Error(data.error || `Auth lookup failed (HTTP ${res.status})`)
  }
  return data
}

/**
 * GET /api/auth/github — full-page redirect into the OAuth flow.
 */
export function loginWithGitHub() {
  window.location.href = `${API_BASE}/api/auth/github`
}

/**
 * POST /api/auth/logout -> { success: true }
 */
export async function logout() {
  const res = await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
  return parseBody(res)
}

/**
 * POST /api/deploy
 * body: { projectName, files: { 'index.html', 'style.css', 'script.js' } }
 * -> { success, url, inspectorUrl } or { success: false, error }
 * (may be HTTP 501 when deploy is not configured — the message is surfaced)
 */
export async function deploy({ projectName, files }) {
  const res = await fetch(`${API_BASE}/api/deploy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ projectName, files }),
  })
  const data = await parseBody(res)
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Deploy failed (HTTP ${res.status})`)
  }
  return data
}

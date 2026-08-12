import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'awb:project'

export const STARTER_PROJECT = {
  name: 'Untitled Project',
  html: `<div class="card">
  <h1>Hello, world 👋</h1>
  <p>Edit the HTML, CSS &amp; JS on the left — the preview updates live.</p>
  <button id="cta">Click me</button>
  <p id="count">Clicks: 0</p>
</div>
`,
  css: `* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, -apple-system, sans-serif;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #0f172a;
}

.card {
  background: #ffffff;
  padding: 2.5rem 3rem;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  text-align: center;
  max-width: 420px;
}

h1 { margin: 0 0 0.5rem; }

button {
  margin-top: 1rem;
  padding: 0.6rem 1.4rem;
  border: 0;
  border-radius: 999px;
  background: #6366f1;
  color: #fff;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.15s ease;
}

button:hover { background: #4f46e5; }
`,
  js: `let count = 0;
const btn = document.getElementById('cta');
const out = document.getElementById('count');

btn.addEventListener('click', () => {
  count += 1;
  out.textContent = 'Clicks: ' + count;
});
`,
}

function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    name: typeof raw.name === 'string' ? raw.name : STARTER_PROJECT.name,
    html: typeof raw.html === 'string' ? raw.html : STARTER_PROJECT.html,
    css: typeof raw.css === 'string' ? raw.css : STARTER_PROJECT.css,
    js: typeof raw.js === 'string' ? raw.js : STARTER_PROJECT.js,
  }
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return normalize(JSON.parse(raw))
  } catch {
    return null
  }
}

function writeToStorage(project) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project))
    return true
  } catch {
    return false
  }
}

/**
 * Project state ({ name, html, css, js }) with localStorage persistence.
 * Autosaves ~800ms after the last edit; also exposes explicit save/load/reset.
 */
export function useProject() {
  const [project, setProject] = useState(() => loadFromStorage() || STARTER_PROJECT)
  const [savedAt, setSavedAt] = useState(null)
  const [dirty, setDirty] = useState(false)

  // Debounced autosave. Skip the very first run (initial mount).
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    setDirty(true)
    const id = setTimeout(() => {
      if (writeToStorage(project)) {
        setSavedAt(Date.now())
        setDirty(false)
      }
    }, 800)
    return () => clearTimeout(id)
  }, [project])

  const setName = useCallback((name) => setProject((p) => ({ ...p, name })), [])
  const setHtml = useCallback((html) => setProject((p) => ({ ...p, html })), [])
  const setCss = useCallback((css) => setProject((p) => ({ ...p, css })), [])
  const setJs = useCallback((js) => setProject((p) => ({ ...p, js })), [])

  // Apply an AI code payload: non-null fields overwrite, nulls are left as-is.
  const applyCode = useCallback((code = {}) => {
    setProject((p) => ({
      ...p,
      html: code.html != null ? code.html : p.html,
      css: code.css != null ? code.css : p.css,
      js: code.js != null ? code.js : p.js,
    }))
  }, [])

  const save = useCallback(() => {
    const ok = writeToStorage(project)
    if (ok) {
      setSavedAt(Date.now())
      setDirty(false)
    }
    return ok
  }, [project])

  const load = useCallback(() => {
    const loaded = loadFromStorage()
    if (loaded) {
      setProject(loaded)
      setDirty(false)
      return true
    }
    return false
  }, [])

  const reset = useCallback(() => {
    setProject(STARTER_PROJECT)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    setSavedAt(null)
    setDirty(false)
  }, [])

  const hasSaved = useCallback(() => {
    try {
      return !!localStorage.getItem(STORAGE_KEY)
    } catch {
      return false
    }
  }, [])

  return {
    project,
    setName,
    setHtml,
    setCss,
    setJs,
    applyCode,
    save,
    load,
    reset,
    hasSaved,
    savedAt,
    dirty,
  }
}

export default useProject

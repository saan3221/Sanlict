# AI Website Builder — Frontend

A three-panel browser IDE (React + Vite + Tailwind + CodeMirror 6) for an
AI-powered website builder. Edit HTML/CSS/JS, see a live sandboxed preview,
chat with an AI that writes code straight into the editors, and deploy to
Vercel.

## Requirements

- Node 22 / npm 10
- A running backend that implements the API contract (see below). Defaults to
  `http://localhost:3001`.

## Setup

```bash
cp .env.example .env      # then edit VITE_API_URL if your backend is elsewhere
npm install
```

## Scripts

```bash
npm run dev       # start Vite dev server on http://localhost:5173
npm run build     # production build into ./dist
npm run preview   # preview the production build
```

## Environment

| Variable       | Default                   | Purpose                      |
| -------------- | ------------------------- | ---------------------------- |
| `VITE_API_URL` | `http://localhost:3001`   | Base URL of the backend API. |

The value is read at build time via `import.meta.env.VITE_API_URL`.

## What you get

- **Top nav** — editable project name, Save / Load, Settings, Deploy to Vercel,
  and GitHub login status/avatar.
- **Editor** — HTML / CSS / JS tabs backed by CodeMirror 6 (syntax highlight,
  line numbers, autocomplete, One Dark theme).
- **Live preview** — a sandboxed `<iframe srcDoc>` (`sandbox="allow-scripts"`)
  that re-renders ~300ms after you stop typing.
- **AI chat** — collapsible panel with a Fast / Balanced / Quality speed
  selector. Returned code is written into the matching editors automatically.
- **Persistence** — the project (name + html/css/js) autosaves to
  `localStorage` under `awb:project`; Save/Load/Reset are also available.

## Backend API contract

All requests go to `${VITE_API_URL}`. Auth-bearing requests use
`credentials: 'include'`.

- `GET  /api/health` → `{ status, providers: [{ name, label, configured, priority, endpoint, models }] }`
- `POST /api/generate` `{ prompt, speed, premium?, context: { html, css, js } }`
  → `{ success, provider, model, message, code: { html|null, css|null, js|null }, usage }`
  (failures return `{ success: false, error }` with HTTP 400/502)
- `GET  /api/auth/user` → `{ authenticated, user: { login, name, avatar_url } | null }`
- `GET  /api/auth/github` → redirect (frontend sets `window.location.href`)
- `POST /api/auth/logout` → `{ success: true }`
- `POST /api/deploy` `{ projectName, files: { 'index.html', 'style.css', 'script.js' } }`
  → `{ success, url, inspectorUrl }` or `{ success: false, error }` (may be 501
  if deploy is not configured — the error message is surfaced to the user).

If the backend is unreachable the UI degrades gracefully (shows an "offline"
state) rather than crashing.

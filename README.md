# AI Website Builder

A free, browser-based website builder. Describe what you want in plain English and
an AI writes the HTML/CSS/JS; edit it live in a CodeMirror editor, watch a sandboxed
preview update as you type, log in with GitHub, and ship to Vercel in one click.

The AI is **multi-provider with automatic fallback** and is **entirely
developer-controlled** — all keys live in backend environment variables. Users never
see, choose, or configure a provider; routing is invisible to them.

```
┌────────────────────────────────────────────────────────────┐
│  Top nav: project name · save · load · settings · deploy · GitHub │
├──────────────────────────────┬───────────────────────────────┤
│  Editor (HTML / CSS / JS)     │  Live preview (sandboxed iframe) │
│  CodeMirror 6                 │  re-renders on a 300ms debounce  │
├──────────────────────────────┴───────────────────────────────┤
│  AI chat panel (collapsible)  →  POST /api/generate            │
└────────────────────────────────────────────────────────────┘
        React + Vite  ⇄  Flask API  ⇄  NVIDIA → OpenCode → DeepSeek → OpenRouter
```

## Repository layout

```
sanlict/
├── frontend/          React + Vite + Tailwind + CodeMirror single-page app
│   ├── src/
│   │   ├── components/   TopNav, EditorTabs, CodeEditor, Preview,
│   │   │                 ChatPanel, SettingsModal, DeployModal
│   │   ├── hooks/        useProject (localStorage), useAI, useDebounce
│   │   └── lib/          api.js (backend client), srcDoc.js (iframe/deploy html)
│   └── .env.example     VITE_API_URL
├── backend/           Flask REST API
│   ├── app.py           app factory + CORS + blueprint registration
│   ├── config/          providers_config.py — the routing table
│   ├── providers/       base, nvidia, opencode, deepseek, openrouter, router
│   ├── routes/          health, generate, auth (GitHub OAuth), deploy (Vercel)
│   ├── utils/           logger, cache (TTL), parse (fenced-code → {html,css,js})
│   └── .env.example     all provider keys + OAuth + Vercel + server config
└── README.md          you are here
```

## Quick start

Run the two apps in separate terminals. The backend must be on port `3001` (the
frontend defaults to `http://localhost:3001`), the frontend on `5173`.

### 1. Backend (Flask, port 3001)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # then add at least NVIDIA_API_KEY
python app.py                        # http://localhost:3001
```

The server boots with **zero** keys set — it just can't generate until one AI
provider is configured. Get a free NVIDIA key at <https://build.nvidia.com> and put
it in `.env` as `NVIDIA_API_KEY=...`. GitHub login and Vercel deploy stay disabled
(their endpoints return `501`) until you add their keys too — everything else works.

Verify:

```bash
curl http://localhost:3001/api/health     # lists each provider + configured:true/false
```

### 2. Frontend (Vite, port 5173)

```bash
cd frontend
npm install
cp .env.example .env                 # VITE_API_URL=http://localhost:3001 (default)
npm run dev                          # http://localhost:5173
```

Open <http://localhost:5173>, type a prompt in the chat panel (e.g. *"a landing page
for a coffee shop"*), and the generated code lands in the editor with the preview
live.

## How the AI routing works

Every provider is OpenAI-compatible (`POST {base_url}/chat/completions`, `Bearer`
auth), so all four are configured purely by env vars — endpoint, model, and key. The
router builds an ordered chain of **only the configured** providers for the requested
speed mode, tries each with exponential-backoff retries on transient errors
(network / `429` / `5xx`), and falls through to the next provider on failure.

| Speed mode  | Chain (configured providers only)          |
|-------------|--------------------------------------------|
| `fast`      | NVIDIA (8B) → OpenCode                      |
| `balanced`  | NVIDIA (70B) → OpenCode → DeepSeek          |
| `quality`   | NVIDIA (70B) → DeepSeek → OpenRouter        |
| `premium`   | **OpenRouter first**, then the above        |

Priority when several are configured: **NVIDIA (free) → OpenCode (free) → DeepSeek
(cheap) → OpenRouter (premium)**. Because URLs and models are env-overridable, a
wrong default (e.g. if a free tier moves) is a one-line change in `.env`, not a code
edit. See `backend/README.md` for the endpoint reference and `backend/.env.example`
for every variable.

## Deployment

**Backend** — `backend/vercel.json` is set up for `@vercel/python`; deploy the
`backend/` directory to Vercel, or run `gunicorn --bind 0.0.0.0:3001 app:app` on
Railway / Render / Fly.io. Set the same env vars there, and set `FRONTEND_URL` to
your deployed frontend origin (used for CORS and the OAuth redirect).

**Frontend** — `npm run build` emits a static `dist/`; deploy `frontend/` to Vercel
(or any static host). Set `VITE_API_URL` to your deployed backend URL at build time.

**In-app one-click deploy** — with `VERCEL_TOKEN` set on the backend, the "Deploy"
button ships the user's generated site (`index.html` + `style.css` + `script.js`) to
Vercel and returns the live URL.

## Security notes

- All provider keys, the GitHub OAuth secret, and the Vercel token live **only** in
  backend env vars. Users cannot add endpoints, change models, or see keys.
- `.env` files are git-ignored at every level. Never commit real secrets.
- The live preview runs in an iframe sandboxed to `allow-scripts` only — generated
  code can't reach the parent page, cookies, or your session.
```

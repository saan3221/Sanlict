# Backend — AI Website Builder API (Flask)

REST API for the website builder. Its core job: take a prompt (+ the current
editor code) and return generated HTML/CSS/JS by calling an LLM through a
multi-provider router with automatic fallback.

## Run locally

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then add at least NVIDIA_API_KEY
python app.py                      # serves on http://localhost:3001
```

Production process manager:

```bash
gunicorn --bind 0.0.0.0:3001 app:app
```

## Endpoints

| Method | Path                  | Purpose                                             |
|--------|-----------------------|-----------------------------------------------------|
| GET    | `/api/health`         | Provider status (`configured` per provider)         |
| POST   | `/api/generate`       | Generate code — `{prompt, speed, premium?, context}`|
| GET    | `/api/auth/github`    | Start GitHub OAuth (501 if not configured)          |
| GET    | `/api/auth/callback`  | OAuth callback → redirects to `FRONTEND_URL`        |
| GET    | `/api/auth/user`      | Current session user                                |
| POST   | `/api/auth/logout`    | Clear session                                       |
| POST   | `/api/deploy`         | Deploy files to Vercel (501 if `VERCEL_TOKEN` unset)|

### `POST /api/generate`

```json
{ "prompt": "Build a landing page for a coffee shop",
  "speed": "balanced",          // "fast" | "balanced" | "quality"
  "premium": false,
  "context": { "html": "", "css": "", "js": "" } }
```

Response:

```json
{ "success": true, "provider": "nvidia", "model": "meta/llama-3.3-70b-instruct",
  "message": "A warm landing page with a hero and menu.",
  "code": { "html": "…", "css": "…", "js": null }, "usage": null }
```

## Provider routing

Providers are OpenAI-compatible (`POST {base}/chat/completions`). The router
builds an ordered chain of **configured** providers per speed mode, retries each
with exponential backoff (network / 429 / 5xx), and falls through on failure:

- **fast** → NVIDIA (8B) → OpenCode
- **balanced** → NVIDIA (70B) → OpenCode → DeepSeek
- **quality** → NVIDIA (70B) → DeepSeek → OpenRouter
- **premium** requests try **OpenRouter first**.

All endpoints/models/keys are env-overridable in `.env` — a wrong default is a
one-line fix, not a code change.

## Deploy the API itself

`vercel.json` is included for `@vercel/python`. Or deploy to Railway / Render /
Fly.io with the `gunicorn` command above.

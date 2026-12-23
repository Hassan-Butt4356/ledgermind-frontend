# LedgerMind frontend

The web app for [LedgerMind](https://github.com/Hassan-Butt4356/ledgermind-backend), a personal finance tracker: import a bank statement,
see where the money went, review what the categorizer was unsure about, check flagged payments, and read a
monthly report written by a local model and fact-checked against your own numbers.

Next.js 16 (App Router, TypeScript), Tailwind CSS 4, no UI or chart libraries. Design: Fintech Precision
(deep green `#123B32`, accent `#16A36A`, background `#F5F8F6`).

![Dashboard](docs/screenshots/dashboard.png)

| | |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Transactions](docs/screenshots/transactions.png) |
| ![AI report](docs/screenshots/reports.png) | ![Import](docs/screenshots/import.png) |

## How it talks to the backend

```
Browser ──▶ Next.js (this app) ──▶ FastAPI backend
            /api/session/*  login, register, logout: the JWT goes into an HttpOnly cookie
            /api/*          every other call, forwarded with  Authorization: Bearer <JWT>
```

- The browser never sees the token: page scripts cannot read the `lm_session` cookie (HttpOnly, SameSite=Lax,
  Secure over HTTPS). `/api/auth/login` and `/api/auth/register` are blocked on the generic proxy so a token
  can only come back through `/api/session/*`.
- Writes from another site are refused (Origin check) on top of SameSite.
- `src/proxy.ts` sends visitors without a session cookie to `/login`. That is only a shortcut: the backend checks
  the JWT on every call, and when it answers 401 (expired, logged out, password changed) the app clears the
  cookie and returns to `/login`.
- The client IP is forwarded in `X-Forwarded-For`, so the backend's login rate limit counts real users.
  Run the backend with `--proxy-headers` and `FORWARDED_ALLOW_IPS=<this server's IP>`.
- No CORS is needed: the browser only ever talks to this app.

## Run it

Needs Node.js 20.9+ and the backend running (see the backend's [RUNNING.md](https://github.com/Hassan-Butt4356/ledgermind-backend/blob/main/RUNNING.md)).

```bash
cp .env.example .env.local        # BACKEND_URL=http://localhost:8000
npm install
npm run dev                       # http://localhost:3000
```

Production build:

```bash
npm run build
npm start                         # or: node .next/standalone/server.js (after copying static files, see below)
```

### Docker

```bash
docker build -t ledgermind-frontend .
docker run -p 3000:3000 -e BACKEND_URL=http://host.docker.internal:8000 ledgermind-frontend
```

To run it next to the backend's compose stack, clone both repositories side by side and add a service like this to the
backend's `docker-compose.yml`:

```yaml
  frontend:
    build: ../ledgermind-frontend
    environment:
      BACKEND_URL: http://app:8000
    ports: ["3000:3000"]
    depends_on: [app]
```

The image uses Next.js `output: "standalone"`: a small Node server plus `.next/static` and `public`, running as
a non-root user.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `BACKEND_URL` | `http://localhost:8000` | The FastAPI backend as seen from this server (not from the browser) |
| `PORT`, `HOSTNAME` | `3000`, `0.0.0.0` in Docker | Where the standalone server listens |

## Pages

| Route | What it does | Backend calls |
| --- | --- | --- |
| `/login`, `/register` | Sign in or create an account; shows the 429 wait time after too many attempts | `/auth/login`, `/auth/register` via `/api/session/*` |
| `/forgot-password`, `/reset-password?token=` | Email a reset link; set a new password from it | `/auth/password-reset/request`, `/auth/password-reset/confirm` |
| `/dashboard?month=` | Totals, spending by category, income vs spending by month, flagged payments, the month's AI report | `/stats/summary`, `/anomalies`, `/anomalies/run`, `/insights/{month}` |
| `/transactions` | Filter by month, category and review status; change a category inline; add a rule | `/transactions`, `PATCH /transactions/{id}`, `/categories`, `/rules` |
| `/import` | Upload a CSV, check the detected columns, follow the categorization progress | `/imports/preview`, `/imports`, `/imports/{id}` |
| `/reports?months=` | Pick one or more months, generate the report, see the facts it was checked against | `/insights`, `/insights/{months}` |
| `/ask` | Two tabs. *My transactions*: ask in plain words, see the answer (a number or a table) and the SQL behind it. *Any database*: describe your own tables in words and get SQL back, checked against those tables | `POST /ask`, `POST /ask/sql` |
| `/review` | Confirm or change uncertain categories; re-run the categorizer | `/transactions?needs_review=true`, `/transactions/recategorize` |
| `/settings` | Account details, change password, log out | `/auth/me`, `/auth/password`, logout |
| `/admin?days=` | Admins only (the backend's `ADMIN_EMAILS`): LLM calls per day, by task and model, latency, tokens, failures, categorization sources, report fact checks, most active accounts | `/admin/llm` |

Every page has a bell in the sidebar (`/notifications`). It checks every 15 seconds and when a report or import
finishes, shows a toast for anything new, and opens the report or transactions on click.

Set the backend's `PASSWORD_RESET_URL` to `https://<this app>/reset-password?token={token}` so reset emails
link here.

## Project layout

```
src/
  proxy.ts                      redirect to /login without a session cookie
  app/
    (auth)/                     login, register, forgot-password, reset-password
    (app)/                      dashboard, transactions, import, reports, review, settings (with the sidebar)
    api/[...path]/route.ts      forwards /api/* to the backend with the bearer token
    api/session/*/route.ts      login/register/logout: sets or clears the HttpOnly cookie
  components/                   UI kit, app shell, charts, tables, dialogs
  lib/api.ts                    browser API client (errors, 401 handling)
  lib/server.ts                 server-only helpers: backend URL, cookie name, origin check
```

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

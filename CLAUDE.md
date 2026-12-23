@AGENTS.md

# LedgerMind frontend

The Next.js UI for LedgerMind, a fully local personal finance tracker. Every page is a client of the FastAPI
backend in the separate repo `ledgermind-backend`. That backend must be running, by default at
`http://localhost:8000` (`BACKEND_URL`).

## Commands

```bash
npm install
npm run dev          # :3000; open http://localhost:3000 (127.0.0.1 is allowed too, see next.config.ts)
npx tsc --noEmit     # type check
npm run lint
npm run build        # standalone output; dev output goes to .next/dev, so build works while dev runs
```

There are no unit tests. Check a UI change by running it, for example with Playwright against `npm run dev`.

## Next.js 16 specifics

This is Next.js 16 (see AGENTS.md: read `node_modules/next/dist/docs/` before you rely on memory).
- `src/proxy.ts` is the old `middleware.ts`.
- `cacheComponents` is on, so a page that reads `useSearchParams` needs a `<Suspense>` wrapper. Existing pages
  show the pattern.

## How it talks to the backend

- `src/app/api/session/*` (login, register, logout) puts the JWT in the HttpOnly `lm_session` cookie. Page
  scripts never see the token.
- `src/app/api/[...path]` forwards every other `/api/*` call to the backend with `Authorization: Bearer`.
- In client code, call the backend only through `api()` from `src/lib/api.ts`.
  - On a 401 it clears the cookie and sends the user to `/login`.
  - Errors arrive as `ApiError`, with a message ready to show.
- Starting or ending a session (login, register, logout, expiry) uses `reloadTo()`, a full page load, never
  `router.push`.
- `src/lib/types.ts` mirrors the backend's `app/schemas.py`. Update both together.

## Layout

- `src/app/(auth)/*`: login, register, password reset. `src/app/(app)/*`: pages inside `AppShell` (the sidebar,
  the review badge and the notification bell).
- `src/components/ui.tsx`: the house components (Button, Card, Chip, Alert, EmptyState, `Icon`, …). Use these,
  not new one-offs.
- `src/components/charts.tsx`: hand-written SVG/HTML charts; there is no chart library.
- `src/components/Notifications.tsx`: the bell, its dropdown and the toast. It polls `/notifications` every 15 s.
  Call `notificationsChanged()` when a page sees a job finish.
- `src/app/globals.css`: the design tokens (Tailwind v4 `@theme`), named "Fintech Precision".
  - Use the token classes (`text-muted`, `bg-accent-soft`, `border-line`, …), not raw hex values.
  - Bright green `accent` is for marks and fills; text uses `green-text`.

## Don't

- Don't add a dependency for something a few lines can do. The app's only runtime dependencies are next, react, react-dom and server-only.
- Don't commit `.env*` files.
- Don't put screenshots that show real account emails into `docs/screenshots`.

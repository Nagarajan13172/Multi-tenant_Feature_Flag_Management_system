# User Frontend

The end-user app. A single, **unauthenticated** page to check whether a feature
is enabled for an organization.

- **Stack:** Vite + React + TypeScript, Tailwind v4, shadcn/ui.
- **Port:** `5175` (fixed via `strictPort` — see CORS note below).

## Prerequisites

- The backend running (see `../backend`).
- Node.js 18+.

## Setup

```bash
npm install
cp .env.example .env   # then set VITE_API_BASE_URL if the backend isn't on :4000
```

`.env`:

```
VITE_API_BASE_URL=http://localhost:4000
```

## Run

```bash
npm run dev      # http://localhost:5175
npm run build    # type-check + production build
npm run preview
```

## What it does

- Pick an organization from a dropdown (`GET /api/organizations/public`) and
  enter a feature key.
- Submit → `POST /api/flags/check { organizationId, feature_key }` →
  shows a green **Enabled** or muted **Disabled** badge with the key checked.
- If the flag doesn't exist for that org, the backend returns
  `{ enabled: false }` and the page shows **Disabled** — handled gracefully,
  not as an error.

> **CORS:** the backend only allows origins 5173/5174/5175, so this app's port
> is pinned with `strictPort: true` in `vite.config.ts`.

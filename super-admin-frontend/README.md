# Super Admin Frontend

The host console for the multi-tenant feature-flag system. Lets the **super
admin** log in, create organizations, and view all organizations.

- **Stack:** Vite + React + TypeScript, Tailwind v4, shadcn/ui, React Router.
- **Port:** `5173` (fixed — the backend's CORS allow-list only permits
  5173/5174/5175, so `vite.config.ts` uses `strictPort`).

## Prerequisites

- The backend running (see `../backend`). Confirm its port in `backend/.env`
  (`PORT`, default `4000`).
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
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
npm run preview  # preview the production build
```

## What it does

- **Login** (`/login`): email + password → `POST /api/auth/super-admin/login`.
  The default seeded credentials are in `backend/.env`
  (`SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`).
- **Dashboard** (`/`, protected): create an organization
  (`POST /api/organizations`) and view all organizations
  (`GET /api/organizations`). Log out clears the token.

The JWT is stored in `localStorage` for this exercise. In production an
httpOnly cookie is the more secure choice (noted in `src/lib/token-storage.ts`).

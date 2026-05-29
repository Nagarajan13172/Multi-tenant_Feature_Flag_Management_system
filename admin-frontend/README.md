# Admin Frontend

The organization-admin app. Lets an **org admin** sign up into an organization,
log in, and manage that organization's feature flags. Flags are scoped to the
admin's org server-side (the org comes from the JWT, never the client).

- **Stack:** Vite + React + TypeScript, Tailwind v4, shadcn/ui, React Router,
  react-hook-form + zod.
- **Port:** `5174` (fixed via `strictPort` — see CORS note below).

## Prerequisites

- The backend running (see `../backend`), and at least one organization created
  by the super admin (so there's something to sign up into).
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
npm run dev      # http://localhost:5174
npm run build    # type-check + production build
npm run preview
```

## What it does

- **Signup** (`/signup`): email, password, and an organization picked from a
  dropdown populated by `GET /api/organizations/public` →
  `POST /api/auth/admin/signup`.
- **Login** (`/login`): `POST /api/auth/admin/login`.
- **Dashboard** (`/`, protected):
  - Feature-flags table → `GET /api/flags` (caller's org only).
  - Toggle a flag with a Switch → `PATCH /api/flags/:id { enabled }`.
  - Create a flag in a dialog → `POST /api/flags`.
  - Delete a flag with a confirm dialog → `DELETE /api/flags/:id`.

The JWT is stored in `localStorage` for this exercise; an httpOnly cookie is the
more secure production choice (noted in `src/lib/token-storage.ts`).

> **CORS:** the backend only allows origins 5173/5174/5175, so this app's port
> is pinned with `strictPort: true` in `vite.config.ts`.

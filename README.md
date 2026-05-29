# Multi-tenant_Feature_Flag_Management_system

A small SaaS-style **multi-tenant feature-flag** platform: one backend serves
many organizations with strict tenant isolation, plus three separate frontends
for the three roles.

- **Super Admin** — creates organizations, views them.
- **Org Admin** — signs up into an org, creates/enables/disables/deletes flags
  for **their org only**.
- **End User** — checks (no login) whether a feature is enabled for an org.

## Structure

```
.
├── backend/                 Node.js + Express + PostgreSQL (pg), bcrypt + JWT
├── super-admin-frontend/    Vite + React + TS  → http://localhost:5173
├── admin-frontend/          Vite + React + TS  → http://localhost:5174
└── user-frontend/           Vite + React + TS  → http://localhost:5175
```

Each folder has its own README with details. Stack: Node/Express, PostgreSQL
(Docker), `pg` with parameterized queries (no ORM), custom bcrypt + JWT auth,
Jest + Supertest. Frontends: Tailwind v4 + shadcn/ui, React Router,
react-hook-form + zod.

## Prerequisites

- Docker Desktop, Node.js 18+.

## Environment files

`.env` files are git-ignored. Create them as below before running.

**`backend/.env`**
```
DATABASE_URL=postgres://flaguser:flagpass@localhost:5432/featureflags
JWT_SECRET=change-me-to-a-long-random-secret
JWT_EXPIRES_IN=24h
SUPER_ADMIN_EMAIL=superadmin@example.com
SUPER_ADMIN_PASSWORD=super-secret-password
PORT=4000
POSTGRES_USER=flaguser
POSTGRES_PASSWORD=flagpass
POSTGRES_DB=featureflags
# Host port Docker publishes Postgres on (override if 5432 is taken; keep
# DATABASE_URL's port in sync).
POSTGRES_PORT=5432
```

**`super-admin-frontend/.env`, `admin-frontend/.env`, `user-frontend/.env`** (all the same)
```
VITE_API_BASE_URL=http://localhost:4000
```

## Run

```bash
# 1. Postgres (from backend/)
cd backend
docker compose up -d

# 2. Backend (installs, migrates schema, seeds the super admin, listens on :4000)
npm install
npm start

# 3. Each frontend (in its own terminal)
cd ../super-admin-frontend && npm install && npm run dev   # :5173
cd ../admin-frontend       && npm install && npm run dev   # :5174
cd ../user-frontend        && npm install && npm run dev   # :5175
```

Super-admin login uses `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` from
`backend/.env`. Org admins self-sign-up; end users don't log in.

## Tests

```bash
cd backend && npm test   # Jest + Supertest (incl. cross-tenant isolation proof)
```

## Notes / design decisions

- **Tenant isolation:** every org-admin flag operation derives `organization_id`
  from the JWT (never the request body/URL); `PATCH`/`DELETE` match on both flag
  id and org, returning 404 otherwise so one org can't detect another's data.
- **Roles** are a constrained column on `users` (`CHECK` on the role value),
  not a separate table — simplest for a fixed role set.
- **End users don't authenticate** — the user app is a public check page; the
  org is selected from a dropdown and sent to `POST /api/flags/check`.
- JWTs are kept in `localStorage` for this exercise; an httpOnly cookie is the
  more secure production choice.

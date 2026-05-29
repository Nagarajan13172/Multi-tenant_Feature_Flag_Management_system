# Multi-Tenant Feature-Flag Backend

A SaaS-style feature-flag service. One backend serves many customer
organizations with strict **tenant isolation**: no organization can ever read or
modify another organization's data.

Three roles:

- **super_admin** (the host) — creates organizations. Seeded from env.
- **org_admin** — manages feature flags for their own org only.
- **end_user** — checks (without auth) whether a feature is on for a given org.

Stack: **Node.js + Express**, **PostgreSQL** (via Docker Compose), the **`pg`**
driver with parameterized queries (no ORM), **bcrypt** + **jsonwebtoken** for
custom auth. Tests: **Jest + Supertest**.

> Backend only. This lives in `Feature_Flag/backend/`; the three frontends will
> sit alongside it later (e.g. `Feature_Flag/frontend-*`). **Run every command
> below from this `backend/` directory.**

---

## Prerequisites

- Docker Desktop (running)
- Node.js 18+ and npm

You do **not** need Postgres installed locally — it runs in Docker.

---

## 1. Configure environment

Copy the example env file and adjust if you like. A ready-to-run `.env` is
already included for local development.

```bash
cp .env.example .env
```

Required values (see `.env.example` for the full list):

| Variable              | Purpose                                              |
| --------------------- | ---------------------------------------------------- |
| `DATABASE_URL`        | Postgres connection string the backend connects with |
| `JWT_SECRET`          | Secret used to sign/verify JWTs                       |
| `SUPER_ADMIN_EMAIL`   | Static super-admin login (seeded on startup)          |
| `SUPER_ADMIN_PASSWORD`| Static super-admin password                           |

The `POSTGRES_*` values in the same file are consumed by `docker-compose.yml`.
Keep them in sync with `DATABASE_URL`.

---

## 2. Start Postgres (Docker)

```bash
docker compose up -d
```

This starts a `postgres:16` container, publishes port **5432**, and stores data
in a named volume (`feature_flag_pgdata`) so it persists across restarts.

Check it's healthy:

```bash
docker compose ps
```

---

## 3. Install dependencies

```bash
npm install
```

---

## 4. Run the backend

```bash
npm start
```

On startup the server:

1. Runs the schema migration (creates `organizations`, `users`, `feature_flags`
   if they don't exist).
2. Seeds the super admin from `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` (only
   if not already present).
3. Listens on `http://localhost:4000` (or `PORT`).

You can also run the steps individually:

```bash
npm run migrate   # create schema
npm run seed      # seed super admin
```

---

## 5. Run the tests

The test suite talks to the **same** Postgres from step 2, so make sure the
container is up. Tests truncate and re-seed the tables, so use a database you're
fine wiping.

```bash
npm test
```

The suite includes the required **cross-tenant isolation** proof (an Org A admin
gets `404` when trying to `PATCH` or `DELETE` a flag belonging to Org B), plus
super-admin login, org creation, admin signup/login, and flag CRUD.

---

## API reference

Base URL: `http://localhost:4000`

All protected endpoints expect `Authorization: Bearer <jwt>`. The JWT carries
`{ userId, role, organizationId }`.

### Auth

| Method & path                      | Auth        | Body                                   | Notes |
| ---------------------------------- | ----------- | -------------------------------------- | ----- |
| `POST /api/auth/super-admin/login` | none        | `{ email, password }`                  | Checks static env creds → JWT |
| `POST /api/auth/admin/signup`      | none        | `{ email, password, organizationId }`  | Creates an `org_admin` → JWT |
| `POST /api/auth/admin/login`       | none        | `{ email, password }`                  | → JWT |

### Organizations

| Method & path                  | Auth          | Body       | Notes |
| ------------------------------ | ------------- | ---------- | ----- |
| `GET  /api/organizations/public` | none        | —          | `[{ id, name }]` only (signup dropdown) |
| `POST /api/organizations`      | super_admin   | `{ name }` | Create an org |
| `GET  /api/organizations`      | super_admin   | —          | List all orgs |

### Feature flags

| Method & path             | Auth        | Body                            | Notes |
| ------------------------- | ----------- | ------------------------------- | ----- |
| `POST   /api/flags`       | org_admin   | `{ feature_key, enabled }`      | org from token |
| `GET    /api/flags`       | org_admin   | —                               | caller's org only |
| `PATCH  /api/flags/:id`   | org_admin   | `{ enabled }`                   | scoped to id **and** org → 404 otherwise |
| `DELETE /api/flags/:id`   | org_admin   | —                               | scoped to id **and** org → 404 otherwise |
| `POST   /api/flags/check` | none        | `{ organizationId, feature_key }` | → `{ enabled: boolean }`; unknown → `false` |

### Status codes

- `400` — body validation failed
- `401` — missing/invalid/expired token, or wrong credentials (generic message)
- `403` — authenticated but wrong role
- `404` — flag not found **in your org** (never reveals another org's data)
- `409` — duplicate org name, duplicate email, or duplicate `feature_key` in the same org

---

## Quick smoke test (curl)

```bash
# 1. Super admin logs in
SUPER=$(curl -s localhost:4000/api/auth/super-admin/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"superadmin@example.com","password":"super-secret-password"}' \
  | sed -E 's/.*"token":"([^"]+)".*/\1/')

# 2. Create an org
curl -s localhost:4000/api/organizations \
  -H "Authorization: Bearer $SUPER" -H 'Content-Type: application/json' \
  -d '{"name":"Acme"}'

# 3. Sign up an org admin (use the org id returned above, e.g. 1)
ADMIN=$(curl -s localhost:4000/api/auth/admin/signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@acme.com","password":"password123","organizationId":1}' \
  | sed -E 's/.*"token":"([^"]+)".*/\1/')

# 4. Create a flag
curl -s localhost:4000/api/flags \
  -H "Authorization: Bearer $ADMIN" -H 'Content-Type: application/json' \
  -d '{"feature_key":"new-dashboard","enabled":true}'

# 5. Public check (no auth)
curl -s localhost:4000/api/flags/check \
  -H 'Content-Type: application/json' \
  -d '{"organizationId":1,"feature_key":"new-dashboard"}'
```

---

## Architecture

SQL lives only in the repository modules; route handlers never build SQL.

```
src/
  server.js                      # entrypoint: migrate + seed + listen
  app.js                         # builds the Express app (CORS, routes, errors)
  config/index.js                # loads + validates env
  db/index.js                    # pg connection pool + query()
  db/migrate.js                  # idempotent schema creation
  db/seed.js                     # seeds the static super admin
  middleware/auth.middleware.js  # authenticate + requireRole(...)
  utils/password.js              # bcrypt hash/verify
  utils/token.js                 # JWT sign/verify
  routes/
    auth.routes.js
    organization.routes.js
    flag.routes.js
  repositories/
    organization.repository.js
    user.repository.js
    flag.repository.js
tests/
  helpers.js
  auth.test.js
  flags.test.js
  isolation.test.js              # cross-tenant isolation proof
```

### How tenant isolation is enforced

- The JWT carries `{ userId, role, organizationId }`.
- For every org-admin flag operation, `organization_id` is read from the **token**,
  never from the request body or URL.
- `PATCH`/`DELETE` match on **both** the flag `id` **and** the caller's
  `organization_id`. If no row matches, the API returns `404` — so a flag in
  another org is indistinguishable from one that doesn't exist.

---

## CORS

An explicit allow-list (never `*`) permits the future frontend dev origins:
`http://localhost:5173`, `http://localhost:5174`, `http://localhost:5175`.

---

## Stopping / resetting

```bash
docker compose down           # stop, keep data
docker compose down -v        # stop and DELETE the data volume
```

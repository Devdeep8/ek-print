# Production deployment

Deploy `user-frontend` and `admin-frontend` as separate Next.js projects on Vercel. On the Docker host run **only the databases and the backends**: PostgreSQL, Redis, `user-backend`, `admin-backend`, and the admin queue worker. There are no frontend or proxy services in the production compose file, and every container is pinned to an `ek-print-*` name.

> Dev and prod share the `ek-print` compose project, container names, and data volumes. Never run both stacks on the same machine at the same time — prod belongs on the server, dev on your laptop.

All production operations are make targets, run from `executor/`:

| Target | Purpose |
| --- | --- |
| `make prod-up` | Build images, start Postgres + Redis, run migrations, ensure the `ek_print_app` role, start both APIs and the worker |
| `make prod-down` | Stop the stack (data volumes are kept) |
| `make prod-restart` | Rebuild and restart everything |
| `make prod-build` | Build the production images without starting them |
| `make prod-migrate` | Run pending migrations (admin-backend owns the schema) |
| `make prod-migrate-status` | Show which migrations have run |
| `make prod-db-role` | (Re-)ensure the restricted `ek_print_app` role and its grants |
| `make prod-ps` / `make prod-logs` | Container status / follow logs (`make prod-logs s=user-backend`) |
| `make prod-psql` / `make prod-redis-cli` | Open consoles on the prod databases |

There is intentionally no `prod-seed` or `prod-wipe` target: never seed production with demo data, and dropping production data should stay a deliberate manual act.

## Configure the backend host

From the `executor/` directory, copy the compose template and fill it in:

```sh
cp .env.production .env
```

Replace every `change-me` value in `executor/.env` with strong, unique `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, and `REDIS_PASSWORD` values. Then open `admin-backend/.env.production` and `user-backend/.env.production` (both are git-ignored) and set real `JWT_LOGIN_SECRET` and `JWT_REFRESH_SECRET` values, and point each backend's `ALLOWED_ORIGIN` at the exact HTTPS origin(s) of the frontend(s) that call it, comma-separated if there is more than one. Keep the real `.env*` files private. `make prod-up` refuses to start while any of these are still placeholder values.

The compose file binds the APIs to `127.0.0.1` only: `api.ekprint.co.in` forwards to the user API at `127.0.0.1:3008`, and `admin-api.ekprint.co.in` forwards to the admin API at `127.0.0.1:3010`. The host ports are configurable with `USER_BACKEND_HOST_PORT` and `ADMIN_BACKEND_HOST_PORT` in `executor/.env`; if changed, update the matching reverse-proxy upstream. These settings change only the host-side ports; the backends continue listening on container ports 3004 and 3006. Do not expose the backend ports directly to the internet: authentication cookies are secure in production and API traffic must use HTTPS.

## Start the stack

```sh
make prod-up
```

One command does the full bring-up: builds the production images, starts Postgres and Redis, runs all migrations from `admin-backend` (the schema owner), creates or refreshes the restricted `ek_print_app` database role, then starts `ek-print-user-backend`, `ek-print-admin-backend`, and `ek-print-admin-backend-worker`, and prints the container status. The migration step runs in a one-off container that is removed as soon as it finishes.

PostgreSQL and Redis publish no ports and are reachable only on the private `ek-print-network`; their data lives in the `ek-print-postgres-data` and `ek-print-redis-data` named volumes.

## The restricted user-backend role

The user API never connects as the Postgres superuser. `make prod-db-role` (run automatically by `prod-up`) creates the `ek_print_app` login role if it is missing, sets its password from `APP_DB_PASSWORD` in `executor/.env` — the same value the compose file injects into user-backend — and grants it:

- `CONNECT` on the database
- `USAGE` on schema `public`
- `SELECT, INSERT, UPDATE, DELETE` on all tables — and the same for tables created later by migrations, via default privileges
- `USAGE, SELECT, UPDATE` on all sequences

The role can read and write application rows but cannot create, alter, or drop schema objects. All migrations and seeders run from `admin-backend` as the `postgres` superuser; `user-backend` keeps only the Sequelize models it uses at runtime.

## Configure Vercel

Create one Vercel project per frontend and set its root directory to `user-frontend` or `admin-frontend`. No frontend Dockerfiles are needed. Set the following Vercel environment variable for the appropriate project in each environment (Production, Preview, and Development as needed):

| Vercel project | `NEXT_PUBLIC_API_URL` |
| --- | --- |
| `user-frontend` | `https://api.example.com` |
| `admin-frontend` | `https://admin-api.example.com` |

Replace these sample URLs with the HTTPS domains configured on the reverse proxy, then redeploy so the build uses the new values. Use HTTPS frontend domains on the same parent site as their API domains (for example, `www.example.com` and `api.example.com`) so browser cookie authentication works with the current `SameSite=Lax` cookie policy. Set the matching frontend origin in each backend's `ALLOWED_ORIGIN`.

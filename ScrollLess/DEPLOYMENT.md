# ScrollLess Deployment Guide

This guide covers local development, a single-host Docker deployment, and the Azure SQL configuration supported by the API. The web UI and API are deployed together; the desktop tracker remains an optional, separately installed Electron app.

## 1. Architecture and deployment limits

```text
Browser ── HTTP(S) ──> Frontend (Nginx, port 80)
                           │ /api/*
                           └────────> Backend (Express, port 4000)
                                           ├── Azure SQL (recommended for cloud)
                                           └── SQLite volume (single-host only)
```

The frontend is built with `/api` as its API URL and Nginx forwards those requests to the backend. The backend port is not published to the host in Compose. A named volume preserves SQLite data across container restarts.

SQLite is suitable for development and a single-host demonstration. Do not run multiple backend replicas with SQLite or rely on a container's writable layer for persistence. For a cloud or horizontally scaled deployment, configure Azure SQL and use a managed HTTPS ingress. TLS termination is not included in the local Compose stack.

## 2. Readiness boundaries

ScrollLess is an academic MVP that can be deployed as a web application; it is not a security- or compliance-certified SaaS. Before handling real user data:

- Put the public site behind HTTPS; the Node API itself serves HTTP.
- Use Azure SQL for cloud persistence. Local SQLite has no application-level encryption, and Azure SQL credentials are used by the current driver (managed identity is not yet supported).
- Keep `ENABLE_DEMO_FEATURES=false`. The demo login and self-service role switch exist for demonstrations, not as production account administration.
- The SQL playground is disabled when demo features are disabled because it accepts arbitrary read queries and is intended only for isolated demonstrations.
- Use a fresh production database. Do not promote the demo database or its known test account into production.
- Add the operational controls your use case needs (for example email verification, password recovery, backup/restore drills, monitoring/alerts, secret rotation, and a reviewed CI pipeline). No automated test suite or CI deployment workflow is currently included.

## 3. Run locally for development

### Prerequisites

- Node.js 22.13 or later and npm
- Windows, macOS, or Linux

From the repository's `ScrollLess` directory, install the two app dependencies:

```powershell
cd backend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

In another terminal:

```powershell
cd frontend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. The API listens on `http://localhost:4000`; check `http://localhost:4000/api/health`. With the example backend environment, Azure SQL placeholders are ignored in development and the persistent `backend/scrollless.db` SQLite file is used. Change `JWT_SECRET` from its example value for any shared environment.

On Windows, `start.bat` starts both development servers in separate terminal windows after dependencies have been installed.

## 4. Deploy with Docker Compose (single host)

### Requirements

- Docker Engine with the Compose plugin, or Docker Desktop with Compose
- Node.js only for generating a secret; it is not required on the deployment host

From the `ScrollLess` directory, create a root `.env` file and set a unique secret:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
notepad .env
```

Replace `JWT_SECRET` with the generated value. Keep `.env` private and out of source control. The supplied `.env.example` deliberately contains no credentials.

Build and start the full stack:

```powershell
docker compose config
docker compose up --build -d
docker compose ps
```

Open `http://localhost:8080`. The demo login is available from the landing page. Verify API readiness directly from the host:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

The backend health check waits for database initialization. If it is unhealthy, inspect startup logs:

```powershell
docker compose logs --tail 100 backend
docker compose logs --tail 100 frontend
```

Routine operations:

```powershell
docker compose up --build -d
docker compose restart
docker compose down
```

`docker compose down` preserves the `scrollless-data` named volume. To intentionally remove all SQLite data as well, use `docker compose down --volumes`; this is destructive.

### Public single-host deployment

1. Provision a Linux host with Docker Compose and a DNS name pointing to it.
2. Configure the host firewall to allow SSH and HTTP/HTTPS only. Do not expose port 4000.
3. Use Azure SQL for production data (see the next section) and set its connection variables in the root `.env`.
4. Put a TLS reverse proxy such as Caddy in front of the frontend on port 8080. For Caddy, a site block can be as small as:
   ```text
   scrollless.example.com {
       reverse_proxy 127.0.0.1:8080
   }
   ```
   Configure automatic HTTPS for the DNS name; do not expose the app over public plain HTTP.
5. Set `CORS_ORIGIN` to the exact public origin, for example `https://scrollless.example.com`.
6. Deploy with `docker compose up --build -d`, verify `/api/health` over HTTPS, and monitor `docker compose logs`.
7. Back up the SQL database using the selected managed database's backup/PITR facilities. If intentionally using SQLite, stop the backend before taking a copy of the `scrollless-data` volume and test restoring that backup.

The Compose stack is intended for one host. Use a managed database and platform ingress for multi-instance/cloud deployments.

## 5. Deploy to Vercel

The repository includes Vercel configuration for the Vite frontend and an Express API function. In the linked Git repository, set the Vercel project's **Root Directory** to `ScrollLess` (the folder containing this guide and `vercel.json`).

Vercel functions do not provide durable local disk. Configure Azure SQL before deployment; SQLite fallback is intentionally rejected in production unless an explicit database path is supplied, and that path would not persist across serverless invocations.

1. From the `ScrollLess` directory, link or create a Vercel project:

   ```powershell
   vercel link
   ```

2. Add production environment variables using the CLI prompts. Paste secret values only into the Vercel CLI/dashboard prompt, not into source control or chat:

   ```powershell
   vercel env add JWT_SECRET production
   vercel env add DB_SERVER production
   vercel env add DB_DATABASE production
   vercel env add DB_USER production
   vercel env add DB_PASSWORD production
   vercel env add ENABLE_DEMO_FEATURES production
   vercel env add DB_ENCRYPT production
   vercel env add DB_TRUST_SERVER_CERTIFICATE production
   ```

   Use a newly generated random `JWT_SECRET` of at least 32 characters, your Azure SQL connection details, `false` for `ENABLE_DEMO_FEATURES`, `true` for `DB_ENCRYPT`, and `false` for `DB_TRUST_SERVER_CERTIFICATE`. The API allows Vercel's deployment hostnames automatically. Add `CORS_ORIGIN` only if a custom domain needs to be explicitly allowed.

3. Ensure the Azure SQL firewall allows the application's outbound network access. Vercel outbound addresses vary by plan/region; for production, use a database/network configuration that supports Vercel egress (for example, a supported static egress feature or private networking integration). Do not broadly open the SQL server to the internet.
4. Deploy and wait for the CLI to print the deployment URL:

   ```powershell
   vercel --prod
   ```

5. Verify `https://<deployment-host>/api/health`, register a new account, sign in, and confirm the app data loads. Check Vercel's Function logs and deployment build logs if health returns 503.

The root `package.json` uses npm workspaces so Vercel can install the frontend and backend dependencies together. `vercel.json` builds the Vite bundle to `frontend/dist`; `api/[...path].js` routes API requests to the Express application. The frontend defaults to the same-origin `/api` path in production.

## 6. Deploy the frontend to Netlify

The root [`netlify.toml`](netlify.toml) sets the Netlify base directory to `frontend`, where the frontend-specific `package-lock.json` includes Rollup's Linux native optional dependency. Netlify uses that lockfile, runs `npm run build`, and publishes `dist`. Keep this base directory in place so Netlify does not install from the root workspace lockfile.

This deploys the static frontend only. Configure `VITE_API_BASE_URL` in the Netlify site's build environment to point to a separately hosted API that allows requests from the Netlify site; the default production API path `/api` expects an API on the same origin.

## 7. Configure Azure SQL

The backend supports Azure SQL through the `mssql` driver and currently authenticates with SQL credentials. Create an Azure SQL logical server and database, restrict its network access to the application host/network, and create a database principal with only the permissions the app needs. Managed identity authentication is not implemented in this app.

1. Create an empty database.
2. Apply [`database/schema.sql`](database/schema.sql) once using Azure Data Studio, SQL Server Management Studio, or the Azure portal query editor. The schema script creates tables and indexes; it is not an idempotent migration.
3. Set these values in the root `.env` used by Compose, or in the backend process environment:

   | Variable | Required | Description |
   | --- | --- | --- |
   | `DB_SERVER` | Yes | Azure SQL host, e.g. `your-server.database.windows.net` |
   | `DB_DATABASE` | Yes | Database name |
   | `DB_USER` | Yes | Database user |
   | `DB_PASSWORD` | Yes | Database password |
   | `DB_ENCRYPT` | No | Defaults to `true`; keep enabled for Azure SQL |
   | `DB_TRUST_SERVER_CERTIFICATE` | No | Defaults to `false`; do not enable for production |

4. Keep `JWT_SECRET` at least 32 characters and unique to this deployment. The backend refuses to start in production if it is missing/weak or if a partially configured Azure SQL connection cannot be used.
5. Rebuild/restart and verify that backend logs say it connected to Azure SQL. Then register a user, log in, and verify that dashboard data persists after restarting the containers.

When Azure SQL is configured, a connection failure in production is a startup error; the application does not silently switch databases. Without SQL variables, Compose explicitly selects the persistent SQLite volume. For non-Compose production runs, set `SQLITE_DB_PATH` to an absolute, persistent writable path if SQLite is deliberately selected.

## 8. Environment reference

| Variable | Default / example | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | Required in production | Signs 7-day authentication tokens; generate a random secret and never commit it |
| `CORS_ORIGIN` | `http://localhost:8080` in Compose | Comma-separated allowed browser origins |
| `ENABLE_DEMO_FEATURES` | `false` in Compose; `true` in local examples | Enables shared demo login and self-service role switching; keep false on public deployments |
| `APP_BIND_ADDRESS` | `127.0.0.1` | Host interface to bind the frontend port; keep localhost when a host TLS proxy is used |
| `APP_PORT` | `8080` | Host port for the frontend container |
| `HOST` | `0.0.0.0` in Compose | Backend listen interface; normally do not change in containers |
| `PORT` | `4000` | Backend listen port |
| `SQLITE_DB_PATH` | `/data/scrollless.db` in Compose | SQLite file path; parent directory is created automatically |
| `DB_SERVER`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD` | Unset in root example | Azure SQL connection settings; set all four together |
| `DB_ENCRYPT` | `true` | Encrypt SQL Server connections |
| `DB_TRUST_SERVER_CERTIFICATE` | `false` | Certificate validation; keep false in production |
| `VITE_API_BASE_URL` | `http://localhost:4000/api` in frontend dev | Frontend API URL, compiled into the web build; Compose sets `/api` |

Changing `VITE_API_BASE_URL` requires rebuilding the frontend image.

Shared demo login, demo-account authentication, self-service role changes, and the arbitrary SQL playground are enabled by default only in local development. Production Compose defaults to disabled: demo login returns 404, role switching returns 403, the SQL playground returns 404, and the corresponding UI controls are hidden. Only enable `ENABLE_DEMO_FEATURES=true` for an isolated evaluation environment with no real user data; demo role changes are not an administrator-controlled RBAC workflow.

## 9. Desktop tracker (optional)

The Electron tracker is a separate Windows desktop application; it is not part of the web deployment. Install and start it from `desktop-agent`:

```powershell
cd desktop-agent
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm start
```

Set `API_BASE_URL` to the deployed API base URL ending in `/api`, and provide a valid user's JWT as `SCROLLLESS_TOKEN`. The API must be reachable from the user's computer over HTTPS. Obtain a token by signing in to the web app and inspecting application storage; never place a reusable production token in a checked-in file. Tracking should only be enabled on devices where the user has permission.

## 10. Pre-release verification

Run these checks before publishing an image:

```powershell
cd backend
npm ci
npm start
```

In a separate terminal, build the production frontend:

```powershell
cd frontend
npm ci
npm run build
```

For a Compose release, additionally run `docker compose config`, start the services, verify frontend `/healthz`, verify API `/api/health`, test registration/login, confirm demo login and role switching are disabled, perform a data update, and verify persistence after a restart. The repository currently has no automated test suite or CI deployment workflow; do not treat a successful image build alone as a full application acceptance test.

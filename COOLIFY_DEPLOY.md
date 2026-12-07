# Deploying VCare CRM to Coolify (PostgreSQL + Redis + Load-Balanced Replicas)

This project is pre-configured for **Coolify** with **PostgreSQL 16** (connection pooling + JSONB GIN indexes), **Redis 7** (shared session/profile cache, refresh token store, token revocation blacklist, distributed login rate limiting), and multi-replica load distribution behind Coolify's Traefik proxy.

## Option A: Deploy with `docker-compose.yml` (Recommended — Single Stack)
1. Push this repository to GitHub / GitLab / Gitea.
2. In **Coolify**, click **+ New Resource → Docker Compose**.
3. Point to your repository and `docker-compose.yml`.
4. Under **Environment Variables**, set strong secrets (based on `.env.example`):
   - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
   - `JWT_SECRET` (e.g., `openssl rand -hex 32`)
   - `JWT_REFRESH_SECRET` (e.g., `openssl rand -hex 32`)
   - `PG_POOL_MAX=25`
5. Assign your domain to the `app` service (port `5000`) in Coolify and enable **HTTPS**.
6. Click **Deploy**.
   - `app` runs **2 replicas** by default (`deploy.replicas: 2`) load-balanced by Traefik, sharing PostgreSQL and Redis so **100+ concurrent logins** are handled smoothly.

## Option B: Deploy `Dockerfile` + Separate Coolify PostgreSQL & Redis Services
1. Create a **PostgreSQL 16** resource and a **Redis 7** resource in Coolify.
2. Create an **Application** resource from your repo using **Build Pack: Dockerfile** (Port `5000`).
3. Set `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` in the Application's Environment Variables.
4. Set **Replicas** to `2` (or more) in Coolify's scaling settings.

## Health Check & Verification
- Health endpoint: `GET https://your-domain.com/api/health`
  - Returns `{ "status": "ok", "db": "postgres", "redis": "connected", "instance": "<container-id>" }`.
- Default seeded Admin credentials on fresh DB: `Admin` / `Admin@123#` (change immediately after first login via **Password** in the top bar).

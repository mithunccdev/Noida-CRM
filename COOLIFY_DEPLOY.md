# Deploying VCare CRM to Coolify (`complaints.kajariabathware.in`)

This project is pre-configured for **Coolify** on a VPS with **PostgreSQL 16** (connection pooling + JSONB GIN indexes), **Redis 7** (shared session/profile cache, refresh token store, token revocation blacklist, distributed login rate limiting), and multi-replica load distribution behind Coolify's Traefik proxy.

## Step 1: DNS Setup
In your DNS provider for `kajariabathware.in`, add an **A record**:
- **Type**: `A`
- **Host / Name**: `complaints`
- **Value**: `<Your VPS Public IP>`
- **TTL**: Auto / `300`

## Step 2: Deploy with `docker-compose.yml` (Recommended — Single Stack)
1. Push this repository (`main`) to GitHub (`https://github.com/mithunccdev/Noida-CRM.git`).
2. In **Coolify**, click **+ New Resource → Docker Compose**.
3. Connect the repository and set **Docker Compose Location** to `/docker-compose.yml`.
4. Under **Environment Variables**, set strong production values (see `.env.example`):
   - `POSTGRES_USER=crmuser`
   - `POSTGRES_PASSWORD=<strong-random-password>`
   - `POSTGRES_DB=crm_vcare`
   - `PG_POOL_MAX=25`
   - `CORS_ORIGINS=https://complaints.kajariabathware.in`
   - `JWT_SECRET=<64-char-hex-from-openssl-rand-hex-32>`
   - `JWT_REFRESH_SECRET=<different-64-char-hex>`
   - `JWT_EXPIRES_IN=1h`
   - `JWT_REFRESH_EXPIRES_IN=7d`
5. Under **Services → `app` → Domains**, set:
   - `https://complaints.kajariabathware.in:5000`
   - Ensure **HTTPS / Let's Encrypt SSL** is enabled.
6. Click **Deploy**.
   - `app` runs **2 replicas** by default (`deploy.replicas: 2` in `docker-compose.yml`), sharing PostgreSQL and Redis. (On a small 1–2 GB RAM VPS, you may reduce `replicas: 1` if needed.)

## Step 3: Health Check & First Login
- Health check URL: `GET https://complaints.kajariabathware.in/api/health`
  - Expected response:
    ```json
    { "status": "ok", "db": "postgres", "redis": "connected", "instance": "<container-id>" }
    ```
- Open `https://complaints.kajariabathware.in` and sign in with the seeded Admin account (`Admin` / `Admin@123#`), then immediately change the password via **Password** in the top navigation bar.

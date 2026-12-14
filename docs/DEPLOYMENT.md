# Deployment & Operations Runbook

This runbook describes environment configuration, production builds, container deployment via Docker and Docker Compose, health verification, and runtime security controls for **Oppenheimer Store (`nifty-oppenheimer-ecommerce`)**.

---

## 1. Environment Variables

Copy `.env.example` to `.env` before running outside local defaults:

```bash
cp .env.example .env
```

| Variable | Default | Required in Production | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `development` | Recommended (`production`) | Enables HSTS, hides stack traces in `errorHandler`, and enforces `JWT_SECRET` guard |
| `PORT` | `5000` | No | Express HTTP listener port (non-negative number) |
| `CORS_ORIGIN` | `*` | Recommended | Allowed browser origin for CORS requests with credentials |
| `JWT_SECRET` | Dev fallback | **Yes** | Server refuses startup (`loadConfig`) if omitted or left on the default dev secret in `production` |
| `JWT_EXPIRES_IN` | `7d` | No | Signed JWT token expiration interval |
| `DEFAULT_PAGE_SIZE` | `12` | No | Default paginated catalog page size |
| `FREE_SHIPPING_THRESHOLD` | `100` | No | Order subtotal threshold for complimentary shipping |
| `DEFAULT_SHIPPING_FEE` | `15` | No | Base flat shipping charge below threshold |
| `DEFAULT_TAX_RATE` | `0.08` | No | Default tax rate multiplier applied at checkout |
| `RATE_LIMIT_WINDOW_MS` | `60000` | No | API rate-limit window duration in milliseconds |
| `RATE_LIMIT_MAX_REQUESTS` | `120` | No | Global per-IP request cap per window under `/api` |
| `VITE_API_BASE_URL` | `/api/v1` | No | Client build API base path |

---

## 2. Production Build & Start (Bare Node.js)

Requires **Node.js 20+**.

```bash
# 1. Install dependencies
npm ci

# 2. Verify lint, TypeScript types, and Vitest suite
npm run ci

# 3. Compile server TypeScript (server/dist) and Vite client bundle (dist)
npm run build

# 4. Run compiled production API server (NODE_ENV=production requires JWT_SECRET)
NODE_ENV=production JWT_SECRET="replace-with-32-plus-char-secret" npm start
```

`server/src/server.ts` handles `SIGINT` and `SIGTERM` by closing active HTTP connections before exiting cleanly.

---

## 3. Container Deployment (Docker & Docker Compose)

### Multi-Stage Dockerfile
The root `Dockerfile` runs two Alpine stages on `node:20-alpine`:
1. **`builder`**: Installs all dependencies (`npm ci`), copies `shared/`, `client/`, `server/`, `scripts/`, `public/`, and root configs, and runs `npm run build`.
2. **`runner`**: Installs production dependencies only (`npm ci --omit=dev`), copies compiled `server/dist/` and `dist/` owned by the unprivileged `node` user (`USER node`), exposes `5000`, and defines a built-in container `HEALTHCHECK` probing `/api/health`.

### Docker Commands (Direct or via `Makefile`)

```bash
# Build image
make docker-build

# Run container with required production secret
docker run --rm -p 5000:5000 -e NODE_ENV=production -e JWT_SECRET="your-strong-secret" oppenheimer-store

# Or orchestrate with Docker Compose
JWT_SECRET="your-strong-secret" CORS_ORIGIN="http://localhost:5000" make compose-up
make compose-down
```

---

## 4. Health Checks & Smoke Verification

Poll the lightweight readiness probe after startup:

```bash
curl -fsS http://127.0.0.1:5000/api/health
```

Expected JSON fields (`status`, `service`, `version`, `timestamp`, and live `stats.products`, `stats.categories`, `stats.orders` counts populated after `seedDatabase()` completes):
```json
{
  "status": "OK",
  "service": "Oppenheimer E-Commerce API",
  "version": "2.0.0",
  "timestamp": "2026-01-01T00:00:00.000Z",
  "stats": {
    "products": 0,
    "categories": 0,
    "orders": 0
  }
}
```

---

## 5. Production Security Posture

- **HTTP Hardening (`securityHeaders`)**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-site`, `X-DNS-Prefetch-Control: off`, `Content-Security-Policy`, and `Strict-Transport-Security` when `NODE_ENV=production`.
- **Server Fingerprint Suppression**: `app.disable('x-powered-by')`.
- **Payload & Prototype Guards**: `1mb` JSON/URL-encoded body cap plus recursive `__proto__`, `constructor`, and `prototype` key removal (`sanitizeBody`).
- **Rate Limiting**: Dedicated auth limiter (`30` requests / `15` minutes) on `/api/v1/auth/login` and `/api/v1/auth/register`, plus periodic pruning of expired rate-limit buckets above `1000` tracked IPs.

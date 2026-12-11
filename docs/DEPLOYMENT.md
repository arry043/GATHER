# GATHER — Production Deployment & Operations Guide

**Date:** December 11, 2026

---

## 1. Prerequisites
- **Node.js:** `v22+`
- **PostgreSQL:** `16+` (managed instance with automated snapshots recommended)
- **Email Provider:** Resend API key (`RESEND_API_KEY`) and verified sender (`EMAIL_FROM`)
- **Object Storage (Production):** Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)

---

## 2. Environment Configuration
1. Copy `apps/api/.env.example` to `apps/api/.env` and set production secrets:
   - `NODE_ENV=production`
   - `DATABASE_URL` (TLS-enabled PostgreSQL connection string)
   - `APP_URL` and `NEXT_PUBLIC_API_URL`
   - `SESSION_SECRET` (32+ random bytes)
   - `RESEND_API_KEY`, `EMAIL_FROM`
   - `CLOUDINARY_*` credentials
2. Copy `apps/web/.env.example` to `apps/web/.env.local` and set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL`.
3. Note: `apps/api/src/config/env.validation.ts` validates required variables at startup and fails fast on invalid configuration.

---

## 3. Database Migration & Admin Bootstrap
```bash
# 1. Build shared types and API
npm run build

# 2. Apply Prisma migrations safely (never use db push in production)
cd apps/api && npx prisma migrate deploy

# 3. Bootstrap the initial Platform Administrator (no hardcoded default password)
ADMIN_EMAIL="admin@yourdomain.com" \
ADMIN_PASSWORD="your-strong-12-plus-char-password" \
ADMIN_FULL_NAME="Platform Administrator" \
npm --workspace=@gather/api run admin:bootstrap
```

---

## 4. Health, Readiness & Graceful Shutdown
- **Liveness:** `GET /api/v1/health` — returns service status and database connectivity.
- **Readiness:** `GET /api/v1/health/ready` — returns HTTP `200` when PostgreSQL is reachable, or HTTP `503` if degraded (wire to load balancer / container readiness probes).
- **Graceful Shutdown:** NestJS `enableShutdownHooks()` closes HTTP connections, Prisma pools, and the email outbox background interval cleanly on `SIGTERM`/`SIGINT`.
- **Request Tracing:** Every response includes `X-Request-Id` and emits structured JSON logs (`requestId`, `method`, `path`, `statusCode`, `durationMs`).

---

## 5. Backup & Recovery Strategy
- **PostgreSQL:** Enable daily automated snapshots + point-in-time recovery (PITR) on your managed PostgreSQL provider. Test `pg_restore` against a staging database before launch.
- **Media Assets:** Uploaded images and files stored in Cloudinary are independent of ephemeral container disks.
- **Email Outbox Recovery:** Transient email failures are persisted in `email_outbox` (`FAILED` / `PENDING`) and retried automatically with exponential backoff by `EmailService`.

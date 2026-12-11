# GATHER — Production Deployment, Release & Rollback Guide

**Date:** December 11, 2026

---

## 1. Hosting Architecture

| Component | Platform | Role |
|---|---|---|
| Frontend (`apps/web`) | **Vercel** | Next.js 15 App Router, SSR public event pages, dashboards, builders |
| Backend (`apps/api`) | **Render** | NestJS 11 REST API, auth, RBAC, transactional capacity, PDF/QR, outbox worker |
| PostgreSQL | **Neon** | Managed PostgreSQL 16+ with TLS (`sslmode=require`) and pooled/direct endpoints |
| File Storage | **Cloudinary** | Persistent media/image/document storage |
| Email | **Resend** | Verified domain transactional email delivery + outbox retry |
| Source Control | **GitHub** | Release commits, CI triggers for Vercel & Render |

---

## 2. Database Provisioning (Neon)
1. Create a Neon project and production database (`gather`).
2. Copy the **pooled** connection string (`-pooler`) as `DATABASE_URL` (with `?sslmode=require`).
3. Copy the **direct** (unpooled) connection string as `DIRECT_DATABASE_URL` for `prisma migrate deploy`.
4. **Never** run `prisma migrate reset`, `prisma db push`, or `db:seed` against production.
5. **Backups:** Enable Neon automated snapshots / PITR according to your Neon plan tier and test restoration into a staging branch before launch.

---

## 3. Backend Deployment (Render)
Use the root [render.yaml](../render.yaml) Blueprint or configure a Render Web Service:
- **Build Command:** `npm ci && npm --workspace=@gather/shared run build && cd apps/api && npx prisma generate && npm run build`
- **Start Command:** `cd apps/api && npx prisma migrate deploy && npm run start:prod`
- **Health Check Path:** `/api/v1/health/ready`
- **Required Env Vars:**
  - `NODE_ENV=production`
  - `API_PREFIX=/api/v1`
  - `TRUST_PROXY=1`
  - `APP_URL=https://<your-frontend-domain>`
  - `DATABASE_URL=<neon-pooled-url>`
  - `AUTH_SECRET=<32+-char-random-secret>`
  - `COOKIE_SAME_SITE=none` (cross-site `vercel.app` + `onrender.com`) or `lax` (same root domain)
  - `COOKIE_DOMAIN=` (blank for cross-site, or `.yourdomain.com` for shared root domain)
  - `RESEND_API_KEY=<resend-key>` and `EMAIL_FROM=GATHER <noreply@yourdomain.com>`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### Initial Platform Admin Bootstrap
Run once from a secure shell connected to the production database (never store `ADMIN_PASSWORD` permanently in Render env vars):
```bash
ADMIN_EMAIL="admin@yourdomain.com" \
ADMIN_PASSWORD="your-strong-12-plus-char-password" \
npm --workspace=@gather/api run admin:bootstrap
```

---

## 4. Frontend Deployment (Vercel)
Configure a Vercel project with Root Directory `apps/web` (using [apps/web/vercel.json](../apps/web/vercel.json)):
- **Env Vars:**
  - `NEXT_PUBLIC_APP_URL=https://<your-frontend-domain>`
  - `NEXT_PUBLIC_API_URL=https://<your-api-domain>/api/v1`
- Never put backend secrets in `NEXT_PUBLIC_*`.

---

## 5. Domain, DNS, HTTPS & Cookie Matrix

| Topology | `APP_URL` | `COOKIE_SAME_SITE` | `COOKIE_DOMAIN` | `Secure` |
|---|---|---|---|---|
| Cross-site (`*.vercel.app` + `*.onrender.com`) | `https://app.vercel.app` | `none` | *(unset)* | `true` |
| Same-site subdomains (`gather.com` + `api.gather.com`) | `https://gather.com` | `lax` | `.gather.com` | `true` |

---

## 6. Monitoring, Health & Investigation
- **Liveness:** `GET /api/v1/health`
- **Readiness:** `GET /api/v1/health/ready` (returns `503` if PostgreSQL is unreachable)
- **Structured Logs:** Every request logs JSON `{ requestId, method, path, statusCode, durationMs }` and sets `X-Request-Id`.
- **Outbox Worker:** `EmailService` runs a single-instance 60s retry cycle with exponential backoff in non-test environments (`onModuleDestroy` clears timers cleanly on shutdown).

---

## 7. Release & Rollback Procedure
1. **Release:**
   - Tag/identify the verified Git commit.
   - Verify `npm run typecheck && npm run lint && npm run build && npm --workspace=@gather/api run test` pass before pushing.
   - Deploy Render (`gather-api`) first so `prisma migrate deploy` applies backward-compatible schema changes before Vercel serves updated UI.
   - Run the Phase 14 production smoke test checklist.
2. **Rollback:**
   - **Frontend (Vercel):** Instant rollback to the previous Vercel deployment in Dashboard / `vercel rollback`.
   - **Backend (Render):** Roll back to the previous Render deploy.
   - **Database:** Because migrations are backward-compatible and additive, application rollbacks do **not** drop tables or data. Never run `prisma migrate reset` in production; restore from a Neon PITR branch if data recovery is ever required.

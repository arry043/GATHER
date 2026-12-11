# GATHER — Security Architecture & Hardening

**Date:** December 11, 2026

---

## 1. Authentication & Session Security
- **Password Hashing:** `scrypt` with per-user cryptographic salt (`apps/api/src/common/crypto/crypto.util.ts`) and constant-time comparison (`timingSafeEqual`).
- **Sessions:** Opaque 256-bit tokens hashed with SHA-256 before storage (`sessions.token_hash`), delivered via `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production).
- **CSRF Protection:** Double-submit CSRF token cookie (`gather_csrf`) verified on cookie-authenticated state-changing requests.
- **Password Change & Reset:** Single-use reset tokens with expiration; password changes revoke all other active sessions for the user.

## 2. Multi-Tenant Isolation & RBAC
- **Server-Derived Tenant Scope:** Organization IDs are resolved from the authenticated session's `activeOrganizationId` and verified against `OrganizationMember` records; frontend-supplied organization IDs are never trusted.
- **Granular Organization Roles (`OrgRolesGuard`):**
  - `ORGANIZATION_OWNER` / `ORGANIZATION_ADMIN`: Full workspace settings, branding, team management, and event operations.
  - `EVENT_MANAGER`: Event lifecycle, landing page builder, form builder, ticketing, participant management, and QR check-in.
  - `VIEWER`: Read-only access to organization events, participants, and analytics.
- **Platform Admin Isolation:** `PlatformAdminGuard` requires `user.isPlatformAdmin === true`. No default admin password is ever hardcoded; admins are provisioned exclusively via `npm --workspace=@gather/api run admin:bootstrap`.

## 3. Data Integrity, Input Validation & Abuse Prevention
- **Shared Zod Validation:** All API payloads are validated with `ZodValidationPipe` using `@gather/shared` schemas.
- **Concurrency Safety:** Ticket capacity and QR check-in use PostgreSQL transactions and atomic conditional updates to prevent overbooking and duplicate check-ins.
- **Idempotency:** Public registration endpoints enforce idempotency keys (`idempotency_key`) to prevent duplicate submissions on retries.
- **XSS & Formula Injection Prevention:** Landing page builder renders only validated section types from a safe registry (no arbitrary HTML/JS execution). CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
- **Security Headers & Logging:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `X-Request-Id` correlation IDs, and structured HTTP logs that exclude passwords, cookies, and tokens.
- **Rate Limiting:** Global and endpoint-specific `@nestjs/throttler` limits on registration, login, password reset, and public endpoints.

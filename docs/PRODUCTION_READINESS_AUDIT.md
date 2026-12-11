# GATHER — Production Readiness Audit

**Date:** December 11, 2026  
**Auditor:** Senior Full-Stack & SaaS Architect  
**Scope:** Full repository audit across `apps/web`, `apps/api`, `packages/shared`, `apps/api/prisma`, and operational/deployment readiness.

---

## 1. Executive Summary

GATHER has a solid, well-structured monorepo foundation (`apps/web`, `apps/api`, `packages/shared`, PostgreSQL + Prisma ORM) with core modules implemented through Phases 00–13 and 9 passing API integration test suites (42 tests). However, before GATHER can launch publicly as a multi-tenant SaaS platform, several critical gaps, static placeholders, missing SaaS entitlements, operational hardening gaps, and Git/documentation deliverables must be completed.

---

## 2. Verification of Existing Modules

| Area | Status | Evidence |
| --- | --- | --- |
| Monorepo & Build | Working | `package.json`, `packages/shared`, `apps/api`, `apps/web`; `npm run build`, `typecheck`, `lint` |
| Database & Migrations | Working | `apps/api/prisma/schema.prisma`, 8 migrations applied to local PostgreSQL `gather` |
| Authentication & Sessions | Partial | `apps/api/src/modules/auth/*`; missing `phone` on signup, password change endpoint, and granular org RBAC |
| Organization Dashboard | **Static/Mocked** | `apps/web/src/components/dashboard/org-overview.tsx` uses hardcoded `METRICS`, `UPCOMING_EVENTS`, `RECENT_REGISTRATIONS`, and static org name |
| Event Management | Partial | `apps/api/src/modules/events/*`; missing duplicate event, complete/archive lifecycle, `eventLogoUrl`, `promotionalVideoUrl`, and close-registrations control |
| Landing Page Builder | Partial | `apps/web/src/app/(organization)/dashboard/events/[eventId]/landing-page/page.tsx` lacks UI for `headingFont`/body font/colors, structured `items[]` CRUD + reorder, section image uploads, and unsaved-change protection |
| Dynamic Form Builder | Working (Core) | `apps/api/src/modules/form-builder/*`, `packages/shared/src/forms/form.schemas.ts`; conditional visibility can be added safely |
| Ticketing & Capacity | Working | `apps/api/src/modules/tickets/*`, `registrations/*`; transactional capacity enforcement verified; needs ticket visibility & registration close toggle |
| Public Event & Registration | Working | `apps/web/src/app/(public)/event/[slug]/page.tsx`, `tickets/[ticketReference]/page.tsx` |
| Participant Management | Partial | `apps/web/src/app/(organization)/dashboard/participants/page.tsx` lacks `dateFrom`/`dateTo` filter inputs and registration cancellation UI |
| QR Check-in & PDF Tickets | Working | `apps/api/src/modules/checkin/*` (with `pdfkit@0.15.2`) |
| Platform Administration | Partial | `apps/api/src/modules/admin/*`; missing secure CLI `PLATFORM_ADMIN` bootstrap & `prisma/seed.ts` |
| SaaS Monetization Readiness | **Missing** | No `Plan`, `OrganizationSubscription`, `UsageRecord`, `BillingHistory`, or backend entitlement enforcement |
| Email Outbox & Storage | Partial | `EmailOutbox` table exists, needs retry/backoff worker; `StorageModule` needs orphaned file cleanup |
| Production Operations | Partial | `HealthController` only has `/health`; missing `/health/ready`, request correlation IDs, structured logging, graceful shutdown, and ops docs |
| Git & Documentation | **Incomplete** | `.git` not initialized; `README.md` lacks ER diagram, tech rationale, seed/test credentials; missing `PRODUCTION_ARCHITECTURE.md`, `SECURITY.md`, `DEPLOYMENT.md` |

---

## 3. Detailed Findings & Remediation Plan

### Finding 1 (Critical): Static Organization Dashboard
- **Files:** `apps/web/src/components/dashboard/org-overview.tsx`
- **Issue:** Displays hardcoded metrics (`18`, `4`, `4,820`, `6`), fake organization name `"Good morning, Tech Innovators Society"`, and static sample events/registrations.
- **Action (Milestone 1):** Wire `OrgOverview` to real `/analytics`, `/events`, and `/participants` APIs scoped to the authenticated organization, handling zero-event onboarding states cleanly.

### Finding 2 (High): Incomplete Participant Management UI
- **Files:** `apps/web/src/app/(organization)/dashboard/participants/page.tsx`
- **Issue:** Backend supports `dateFrom`/`dateTo` and registration cancellation, but the UI lacks date range filter inputs and a cancellation action button.
- **Action (Milestone 1):** Add `dateFrom`/`dateTo` filter controls and a confirmation-backed Cancel Registration action.

### Finding 3 (High): Auth, Granular Org RBAC & Event Lifecycle Gaps
- **Files:** `packages/shared/src/auth/auth.schemas.ts`, `packages/shared/src/events/event.schemas.ts`, `apps/api/src/modules/auth/*`, `apps/api/src/modules/events/*`, `apps/api/prisma/schema.prisma`
- **Issue:**
  - `registerSchema` lacks `phone`.
  - No authenticated password change endpoint.
  - Organization membership lacks granular role permissions (`OWNER`, `ADMIN`, `EVENT_MANAGER`, `VIEWER`) enforced by backend guards.
  - Events lack `eventLogoUrl`, `promotionalVideoUrl`, `duplicate`, `complete`, `archive`, and explicit `registrationClosed` / close-registrations control.
  - No secure CLI bootstrap for `PLATFORM_ADMIN` or demo seed script (`prisma/seed.ts`).
- **Action (Milestone 2):** Extend schema/DTOs/services/guards incrementally, add UI controls, and create `apps/api/src/scripts/bootstrap-admin.ts` and `apps/api/prisma/seed.ts`.

### Finding 4 (High): Landing Page Builder & Form Builder Completeness
- **Files:** `apps/web/src/app/(organization)/dashboard/events/[eventId]/landing-page/page.tsx`, `apps/web/src/components/landing-page/landing-page-renderer.tsx`
- **Issue:** Builder UI does not expose `headingFont`, `bodyFont`, text/button colors, structured `items[]` CRUD + reordering for schedule/speakers/sponsors/FAQs/highlights, section image upload, or unsaved-change protection.
- **Action (Milestone 3):** Build full configuration UI for theme fonts/colors/buttons, structured item editors with add/edit/remove/reorder, section image upload, unsaved-change warning, and safe conditional visibility support in the form builder.

### Finding 5 (High): SaaS Subscription & Entitlements Architecture Missing
- **Files:** `apps/api/prisma/schema.prisma`, `packages/shared`, `apps/api/src/modules/*`, `apps/web/src/app/(organization)/dashboard/settings/page.tsx`
- **Issue:** No domain model or backend enforcement for plans, entitlements, usage tracking, trials, or billing history.
- **Action (Milestone 4):** Add `Plan`, `OrganizationSubscription`, `UsageRecord`, and `BillingHistory` models via incremental Prisma migration; seed default `FREE` plan; enforce event/registration/storage/team-member limits cleanly on the backend; expose Workspace Plan & Usage UI without fake payment gateways.

### Finding 6 (Medium): Background Outbox Processing, Media Cleanup & Ops Hardening
- **Files:** `apps/api/src/modules/email/*`, `apps/api/src/modules/storage/*`, `apps/api/src/modules/health/*`, `apps/api/src/main.ts`
- **Issue:** Outbox lacks scheduled retry/backoff processor; orphaned files are not cleaned up; `/health/ready`, correlation IDs, structured JSON logging, and graceful shutdown hooks are missing.
- **Action (Milestone 5):** Implement outbox retry processor with exponential backoff, orphaned media cleanup service, `/health/ready` DB check, correlation ID middleware, structured logger, and graceful shutdown.

### Finding 7 (High): Git History, Tests & Production Documentation
- **Files:** `.git`, `README.md`, `docs/*`
- **Issue:** Repository is not initialized in Git; docs lack production architecture, security, deployment, ER diagram, and test/seed instructions.
- **Action (Milestone 6):** Expand unit/integration/concurrency/entitlement tests, run full verification suite, initialize Git with milestone commits, and author all required documentation.

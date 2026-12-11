# GATHER — Production Architecture

**Date:** December 11, 2026

---

## 1. System Topology

GATHER is structured as an npm workspaces monorepo with three primary packages:

- **`apps/web` (Next.js 15 App Router, React 19, TypeScript):** Serves the public marketing pages, public event landing pages (`/event/[slug]`), public digital ticket viewer (`/tickets/[ticketReference]`), authentication flows (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`), the multi-tenant Organization Dashboard (`/dashboard/*`), and the isolated Platform Admin Console (`/admin/*`).
- **`apps/api` (NestJS 11, TypeScript, Prisma ORM):** Exposes versioned REST APIs under `/api/v1/*`, enforces session cookie + CSRF authentication, multi-tenant organization membership and RBAC (`@OrgRoles`), subscription entitlements, transactional capacity enforcement, QR verification, PDF ticket generation (`pdfkit`), and asynchronous email outbox retries.
- **`packages/shared` (TypeScript + Zod):** Single source of truth for request/response DTOs, validation schemas, role definitions, section registries, and dynamic form field registries shared across frontend and backend.

---

## 2. Database & Multi-Tenant Model

PostgreSQL (via Prisma ORM) stores all state with foreign-key integrity and tenant-scoped indexes (`organizationId`):

- **Identity & Access:** `User`, `Organization`, `OrganizationMember` (roles: `ORGANIZATION_OWNER`, `ORGANIZATION_ADMIN`, `EVENT_MANAGER`, `VIEWER`, `ORGANIZATION_MEMBER`), `Session`, `VerificationToken`, `PasswordResetToken`, `TeamInvitation`.
- **Events & Builders:** `Event` (`DRAFT`, `PUBLISHED`, `CANCELLED`, `COMPLETED`, `ARCHIVED`), `EventMedia`, `LandingPage`, `LandingPageSection`, `RegistrationForm`, `RegistrationField`, `RegistrationFieldOption`, `UploadedRegistrationFile`.
- **Ticketing, Registrations & Check-In:** `TicketCategory`, `Registration`, `RegistrationResponse`, `DigitalTicket`, `CheckInRecord`, `WaitlistEntry`.
- **SaaS Monetization Readiness:** `Plan` (`FREE`, `PRO`), `OrganizationSubscription` (`ACTIVE`, `TRIALING`, `PAST_DUE`, `CANCELLED`), `UsageRecord`, `BillingHistory`.
- **Operations & Governance:** `EmailOutbox`, `EventReport`, `AdminActivityLog`, `Notification`, `ActivityLog`, `SystemHealthCheck`.

---

## 3. SaaS Monetization & Entitlement Architecture

GATHER launches on a free-access model (`FREE` plan assigned automatically to every organization) without requiring a payment gateway. The architecture is monetization-ready:

1. **Plan Catalog (`plans`):** Defines `maxEvents`, `maxRegistrationsPerEvent`, `maxTeamMembers`, and `maxStorageBytes` per tier.
2. **Subscription Lifecycle (`organization_subscriptions`):** Tracks active plan, status (`ACTIVE`, `TRIALING`, `PAST_DUE`, `CANCELLED`), and billing periods.
3. **Live Usage Metering (`usage_records`):** Computes and caches active events, team members, confirmed registrations, and storage consumption.
4. **Backend Enforcement (`SubscriptionsService`):** Guards event creation/duplication, team invitations, registration limits, and storage quotas server-side.
5. **Future Billing Integration:** When Stripe or Razorpay is authorized, a `BillingWebhookController` can update `OrganizationSubscription.planId`, `status`, and append `BillingHistory` rows without changing any core event, form, or ticketing modules.

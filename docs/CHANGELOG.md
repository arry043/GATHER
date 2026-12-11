# Changelog

All notable changes to **GATHER** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0), and this project follows Semantic Versioning.

## [Unreleased]

### Added
- **Production SaaS Readiness (Phase 14)**:
  - Replaced static dashboard data in `OrgOverview` with live `/analytics`, `/events`, and `/participants` API queries, including zero-event empty states.
  - Added `dateFrom`/`dateTo` filter inputs and registration cancellation UI in the Organization Participants dashboard.
  - Added `phone` on organization signup, `POST /api/v1/auth/change-password`, and granular RBAC (`ORGANIZATION_OWNER`, `ORGANIZATION_ADMIN`, `EVENT_MANAGER`, `VIEWER`) enforced by `OrgRolesGuard`.
  - Extended `EventStatus` (`COMPLETED`, `ARCHIVED`) and added event duplication, completion, archival, registration closure, `eventLogoUrl`, and `promotionalVideoUrl`.
  - Enhanced Landing Page Builder with theme font/accent/button controls, structured `items[]` CRUD & reordering, section image uploads, and unsaved-change protection.
  - Added SaaS subscription & entitlement architecture (`Plan`, `OrganizationSubscription`, `UsageRecord`, `BillingHistory` models, `SubscriptionsModule`, backend quota guards, and Workspace Plan & Usage UI).
  - Hardened operations with `EmailService` background outbox retry worker, `GET /api/v1/health/ready`, `X-Request-Id` correlation headers, structured HTTP logging, graceful shutdown hooks, `admin:bootstrap`, and `db:seed` CLI scripts.
  - Added production documentation (`PRODUCTION_READINESS_AUDIT.md`, `PRODUCTION_ARCHITECTURE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `FINAL_PRODUCTION_READINESS_REPORT.md`) and `phase14.saas-production.spec.ts` integration tests.

## [0.1.0] - 2026-12-11

### Added

- **Phase 00 — Project Foundation**:
  - Monorepo workspace structure with `apps/web` (Next.js 15 App Router), `apps/api` (NestJS 11), `packages/shared` (`@gather/shared`), and `docs/`.
  - TypeScript strict configuration, ESLint (`@typescript-eslint/no-explicit-any: error`), and Prettier across all workspaces.
  - `.gitignore`, root `.env.example`, `apps/api/.env.example`, `apps/web/.env.example`, and Zod startup environment validation in `apps/api` and `apps/web`.
  - Prisma ORM configuration (`apps/api/prisma/schema.prisma`), `PrismaService`, and `GET /api/v1/health` endpoint verifying PostgreSQL connectivity.
  - Root `README.md` with installation, environment, database, build, and development instructions.
- **Phase 01 — Design System and Application Shell**:
  - `DESIGN.md` CSS custom properties (`apps/web/src/styles/tokens.css`), `next/font/google` typography (`Source Serif 4`, `Inter`, `Source Code Pro`), and Tailwind theme mapping (`apps/web/tailwind.config.ts`).
  - Reusable UI primitive library under `apps/web/src/components/ui/`: `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `FormField`, `Card`, `Badge`, `Avatar`, `DropdownMenu`, `Dialog`, `Tabs`, `Table`, `Pagination`, `Tooltip`, `Skeleton`, `Spinner`, `EmptyState`, and `ToastProvider`/`useToast`.
  - Three distinct responsive application shells:
    - **Public Website** (`PublicHeader`, `PublicFooter`, `HomepageHero`, `HomepageSections`) matching the `public_homepage` Stitch reference.
    - **Organization Dashboard** (`OrgShell`, `OrgOverview`) with persistent desktop sidebar, mobile drawer, organization switcher, breadcrumbs, user menu, and search/action topbar matching `organization_dashboard`.
    - **Platform Admin Dashboard** (`AdminShell`, `AdminOverview`) with isolated admin navigation and header.
- **Phase 02 — Authentication and Organizations**:
  - Prisma models & migration `20261211074540_phase_02_auth_orgs` (`User`, `Organization`, `OrganizationMember`, `Session`, `VerificationToken`, `PasswordResetToken`, `EmailOutbox`, `Role`).
  - `scrypt` password hashing, HTTP-only `gather_session` cookie, `gather_csrf` / `x-csrf-token` protection, rate limiting (`@nestjs/throttler`), and Resend/`EmailOutbox` email service.
  - Auth endpoints (`/auth/register`, `/login`, `/logout`, `/me`, `/verify-email`, `/resend-verification`, `/forgot-password`, `/reset-password`, `/switch-organization`) and Organization endpoints (`/organizations/me`, `/organizations/me/logo`, `/organizations/me/members`).
  - Protected `/dashboard` routes, auth pages (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`), and organization settings UI.
- **Phase 03 — Event Management**:
  - Prisma models & migration `20261211074924_phase_03_events` (`Event`, `EventMedia`, `EventType`, `EventStatus`, `EventVisibility`).
  - Full event CRUD, lifecycle transitions (`DRAFT -> PUBLISHED -> CANCELLED`, `PUBLISHED -> DRAFT`), validated cover/gallery media uploads (`StorageService` with Cloudinary or local disk fallback), and public event endpoints (`/public/events`, `/public/events/:slug`).
  - Organization event dashboard (`/dashboard/events`, `/dashboard/events/new`, `/dashboard/events/[eventId]`) and public `/explore` directory.
- **Phase 04 — Landing Page Builder**:
  - Prisma models & migration `20261211075148_phase_04_landing_pages` (`LandingPage`, `LandingPageSection`, `LandingPageTemplate`, `LandingPageSectionType`).
  - Shared `SECTION_REGISTRY` (13 section types) and `TEMPLATE_PRESETS` (`EDITORIAL`, `CONFERENCE`, `CREATIVE`) in `@gather/shared`.
  - Landing Page Builder API (`/events/:eventId/landing-page`, sections CRUD, duplicate, transactional reorder) and public endpoint (`/public/events/:slug/landing-page`).
  - Interactive 3-pane Landing Page Builder UI (`/dashboard/events/[eventId]/landing-page`) with `@dnd-kit` drag-and-drop reordering, undo/redo, live Desktop/Tablet/Mobile preview, and public event renderer (`/event/[slug]`).
- **Phase 05 — Dynamic Form Builder**:
  - Prisma models & migration `20261211080026_phase_05_forms` (`RegistrationForm`, `RegistrationField`, `RegistrationFieldOption`, `UploadedRegistrationFile`, `RegistrationFieldType`).
  - Shared `FIELD_REGISTRY` (13 field types) and `validateFormSubmission` in `@gather/shared`.
  - Form Builder API (`/events/:eventId/form`, fields CRUD, duplicate, reorder) and public endpoints (`/public/events/:slug/form`, `/public/events/:slug/uploads`).
  - Shared `DynamicFormRenderer` and 3-pane Form Builder UI (`/dashboard/events/[eventId]/form`).
- **Phase 06 — Ticket and Capacity Management**:
  - Prisma models & migration `20261211080243_phase_06_tickets` (`TicketCategory`, `TicketKind`, `Event.maxCapacity`, `Event.registeredCount`) with PostgreSQL `CHECK` constraints enforcing capacity invariants.
  - Ticket & Capacity API (`/events/:eventId/tickets`, `/events/:eventId/capacity`, `/public/events/:slug/tickets`) and dashboard UI (`/dashboard/events/[eventId]/tickets`).
- **Phase 07 — Publishing and Public Event Pages**:
  - Server-rendered `/event/[slug]` with `generateMetadata` (canonical URL, Open Graph, robots directives), JSON-LD `schema.org/Event`, dynamic landing page rendering, and authoritative registration availability states.
- **Phase 08 — Participant Registration**:
  - Prisma models & migration `20261211080432_phase_08_registrations` (`Registration`, `RegistrationResponse`, `RegistrationStatus`, `EmailOutbox` retry fields).
  - Transactional, concurrency-safe registration endpoint `POST /public/events/:slug/register` with atomic SQL capacity updates, `(eventId, idempotencyKey)` + `requestHash` idempotency, and asynchronous `EmailOutbox` confirmation delivery.
  - Public ticket selection, dynamic form submission, and confirmation screen on `/event/[slug]`.
- **Phase 09 — Participant Management and Analytics**:
  - Organization-scoped participant table (`GET /participants`), participant details (`GET /participants/:registrationId`), UTF-8 CSV export with formula-injection neutralization (`GET /participants/export`), and PostgreSQL aggregate analytics (`GET /analytics`).
  - Dashboard UI at `/dashboard/participants` and `/dashboard/analytics`.
- **Phase 10 — Digital Tickets and QR Check-in**:
  - Prisma models & migration `20261211081340_phase_10_tickets_checkin` (`DigitalTicket`, `CheckInRecord`).
  - HMAC-SHA256 QR payload generation, token-authenticated digital ticket viewer (`/tickets/[ticketReference]`), server-side `PDFKit` ticket PDF download, and atomic concurrent-safe check-in (`/events/:eventId/check-in`) with camera QR scanning & manual fallback at `/dashboard/check-in`.
- **Phase 11 — Platform Administration**:
  - Prisma models & migration `20261211081655_phase_11_12_admin_enhancements` (`EventReport`, `AdminActivityLog`).
  - Protected `PLATFORM_ADMIN` API (`/admin/dashboard`, `/admin/organizations`, `/admin/events`, `/admin/reports`, `/admin/activity`) and isolated `/admin/*` console.
- **Phase 12 — Additional Product Enhancements**:
  - Template content preservation on template switching, transactional registration cancellation with capacity restoration, waitlist enrollment & promotion (`WaitlistEntry`), team invitations & last-owner protection (`TeamInvitation`), organization `Notification` & `ActivityLog` models, and social share / copy-link controls.
- **Phase 13 — Quality Assurance and Security**:
  - Security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-DNS-Prefetch-Control`), full regression across 8 integration test suites (42 tests), TypeScript strict checks, ESLint, Prettier, and Next.js/NestJS production builds.

## Versioning Guidelines

GATHER follows Semantic Versioning:

- **MAJOR** (`1.0.0`): Incompatible changes or major architectural releases.
- **MINOR** (`0.2.0`): New features and backward-compatible functionality.
- **PATCH** (`0.1.1`): Bug fixes and backward-compatible improvements.

## Change Categories

Use these categories when documenting changes:

- **Added** — New features or functionality.
- **Changed** — Changes to existing functionality.
- **Deprecated** — Features that will be removed in a future release.
- **Removed** — Removed features or functionality.
- **Fixed** — Bug fixes.
- **Security** — Security-related improvements or fixes.

## Changelog Entry Template

For every release, use the following structure:

```markdown
## [X.Y.Z] - YYYY-MM-DD

### Added

- Description of the new feature.

### Changed

- Description of the improvement.

### Fixed

- Description of the bug fix.

### Security

- Description of the security improvement.
```

## Documentation Guidelines

1. Update this file whenever a meaningful project change is completed.
2. Document actual implemented changes, not merely planned or proposed features.
3. Group related changes under the appropriate category.
4. Include the release date when a version is released.
5. Keep entries concise, clear, and understandable.
6. Do not delete historical release entries.
7. Keep unreleased changes under `[Unreleased]` until a release is published.

---

**Project:** GATHER  
**Product:** Event Management & Registration SaaS  
**Changelog Format:** Keep a Changelog  
**Versioning:** Semantic Versioning

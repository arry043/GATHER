# GATHER — Event Management & Registration SaaS

GATHER is an editorial event management and registration platform built as a TypeScript monorepo with Next.js (App Router), NestJS, Prisma, and PostgreSQL.

## Repository Structure

```text
gather/
├── apps/
│   ├── web/                 # Next.js 15 frontend (App Router, Tailwind CSS, GATHER design system)
│   └── api/                 # NestJS 11 backend (REST API, Prisma ORM, PostgreSQL)
├── packages/
│   └── shared/              # Shared TypeScript types and constants (@gather/shared)
├── docs/                    # Product requirements, architecture, design system, and Stitch references
├── .env.example             # Root environment template
└── package.json             # npm workspaces root scripts
```

## Prerequisites

- **Node.js** `>= 20.0.0` (verified with `v22.23.3`)
- **npm** `>= 10.0.0` (verified with `10.9.9`)
- **PostgreSQL** `>= 15` running locally or accessible via `DATABASE_URL`

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the environment templates for the backend and frontend:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Update `apps/api/.env` with your PostgreSQL connection string (`DATABASE_URL`). Example:

```env
NODE_ENV=development
PORT=4000
APP_URL=http://localhost:3000
API_PREFIX=/api/v1
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gather?schema=public
```

### 3. Database Setup & Prisma

Create the PostgreSQL database (if it does not exist yet):

```bash
createdb gather
```

Generate the Prisma client and push the schema to PostgreSQL:

```bash
npm run db:generate
npm run db:push
```

For schema migrations in later phases:

```bash
npm run db:migrate
```

### 4. Run Development Servers

Start both the NestJS API (`http://localhost:4000/api/v1`) and Next.js frontend (`http://localhost:3000`):

```bash
npm run dev
```

Or run each app individually:

```bash
npm run dev:api
npm run dev:web
```

Verify API health & readiness:

```bash
curl http://localhost:4000/api/v1/health
curl http://localhost:4000/api/v1/health/ready
```

### 5. Seed Demo Data & Bootstrap Platform Admin

No default passwords are hardcoded. Provide your own passwords via environment variables:

```bash
# Build first so CLI scripts are compiled
npm run build

# Seed demo organization, organizer, published event, tickets, and form
SEED_DEMO_EMAIL="organizer@techinnovators.demo" \
SEED_DEMO_PASSWORD="YourDemoPassword123!" \
npm --workspace=@gather/api run db:seed

# Bootstrap an isolated Platform Administrator account (min 12-char password)
ADMIN_EMAIL="admin@gather.example" \
ADMIN_PASSWORD="StrongAdminPassword123!" \
npm --workspace=@gather/api run admin:bootstrap
```

## Technology Rationale

- **Next.js 15 (App Router) + React 19 + TypeScript:** Server-rendered public event pages for SEO/Open Graph metadata paired with interactive client-side builders and dashboards.
- **NestJS 11 + Prisma ORM + PostgreSQL:** Modular backend architecture with strict DTO validation (`@gather/shared` Zod schemas), transactional capacity enforcement, and relational multi-tenant isolation.
- **`@gather/shared` Workspace:** Single source of truth for Zod validation schemas, role enums, landing page section registries, and dynamic form field registries.

## Database Schema Overview (ER Summary)

```
User ──< OrganizationMember >── Organization ──< Event
  │                                  │            ├── EventMedia
  └── Session                        │            ├── LandingPage ──< LandingPageSection
                                     │            ├── RegistrationForm ──< RegistrationField ──< RegistrationFieldOption
                                     │            ├── TicketCategory ──< Registration ──< RegistrationResponse
                                     │            │                        └── DigitalTicket ──< CheckInRecord
                                     │            └── WaitlistEntry
                                     ├── OrganizationSubscription >── Plan
                                     ├── UsageRecord / BillingHistory
                                     └── TeamInvitation / Notification / ActivityLog
```

## Build, Test, Lint & Typecheck

```bash
npm run build                        # Build @gather/shared, @gather/api, and @gather/web
npm --workspace=@gather/api run test # Run all 10 API integration test suites (46 tests)
npm run typecheck                    # Run TypeScript strict type checks across all workspaces
npm run lint                         # Run ESLint across all workspaces
npm run format:check                 # Check Prettier formatting
```

## Completed vs. Deferred Scope

- **Completed:** Multi-tenant auth & RBAC (`OWNER`, `ADMIN`, `EVENT_MANAGER`, `VIEWER`), event lifecycle (`DRAFT`, `PUBLISHED`, `CANCELLED`, `COMPLETED`, `ARCHIVED`, duplicate), no-code landing page builder (3 templates, DnD, theme fonts/buttons, structured items, live preview), dynamic form builder (13 field types + uploads), free ticketing & transactional capacity enforcement, public registration + idempotency + outbox email retries, participant management + CSV export, QR tickets + PDF download + atomic check-in, platform admin console + CLI bootstrap, and SaaS subscription/entitlement readiness (`FREE` & `PRO` plans, usage tracking, backend quota guards).
- **Deferred (By Design):** Paid payment gateway integration (Stripe/Razorpay) is deferred until monetization is authorized; tickets remain free-only for initial launch.

## Documentation

- [docs/README.md](./docs/README.md) — Documentation & Stitch design-reference index
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Product & functional requirements
- [docs/DESIGN.md](./docs/DESIGN.md) — GATHER design system tokens & typography
- [docs/IMPLEMENTATION.md](./docs/IMPLEMENTATION.md) — Technical architecture & roadmap
- [docs/PRODUCTION_ARCHITECTURE.md](./docs/PRODUCTION_ARCHITECTURE.md) — Production topology & SaaS entitlement design
- [docs/SECURITY.md](./docs/SECURITY.md) — Security controls, RBAC & tenant isolation
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Deployment, migrations, health checks & recovery
- [docs/CHANGELOG.md](./docs/CHANGELOG.md) — Project changelog

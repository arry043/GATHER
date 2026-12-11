# IMPLEMENTATION.md

# GATHER — Technical Implementation Blueprint

**Project:** GATHER — Event Management & Registration SaaS  
**Document:** Implementation & Technical Execution Plan  
**Version:** 1.0.0  
**Status:** Proposed Technical Baseline  
**Related Documents:** `REQUIREMENTS.md`, `DESIGN.md`, `CHANGELOG.md`

---

# 1. IMPLEMENTATION OVERVIEW

## 1.1 Objective

This document defines how GATHER will be designed, developed, tested, deployed, and maintained.

It translates the functional requirements into a practical engineering implementation plan.

The implementation must deliver:

- A responsive public website.
- A secure organization authentication system.
- An organization dashboard.
- A complete event creation and management workflow.
- A visual landing page builder.
- A dynamic registration form builder.
- Ticket and capacity management.
- Public event pages.
- Participant registration.
- Digital QR tickets.
- Event analytics.
- QR-based attendee check-in.
- A separate platform administration panel.

## 1.2 Implementation Philosophy

The project will follow these principles:

1. Build functionality before unnecessary complexity.
2. Implement core requirements before bonus features.
3. Maintain strict organization-level data isolation.
4. Use reusable frontend components.
5. Keep business logic separate from UI components.
6. Enforce validation on the backend.
7. Protect data integrity through database constraints and transactions.
8. Make important workflows testable.
9. Maintain clean documentation.
10. Build for production deployment rather than a temporary demonstration.

## 1.3 Development Strategy

Development will follow a phased approach.

<box>
  <list connector="solid" marker="number" gap={2}>
    <list-item>Project initialization and architecture</list-item>
    <list-item>Authentication and organization management</list-item>
    <list-item>Event creation and management</list-item>
    <list-item>Landing page builder</list-item>
    <list-item>Dynamic registration form builder</list-item>
    <list-item>Ticket and capacity management</list-item>
    <list-item>Public event publishing</list-item>
    <list-item>Participant registration</list-item>
    <list-item>Analytics and participant management</list-item>
    <list-item>Bonus features and admin panel</list-item>
    <list-item>Testing, security and production deployment</list-item>
  </list>
</box>

---

# 2. PROPOSED TECHNOLOGY STACK

The following is the recommended implementation baseline. These are proposed technical decisions, not claims that the technologies have already been configured.

## 2.1 Frontend

| Technology      | Purpose                       |
| --------------- | ----------------------------- |
| Next.js         | React application framework   |
| React           | Component-based UI            |
| TypeScript      | Type safety                   |
| Tailwind CSS    | Styling                       |
| shadcn/ui       | Reusable UI primitives        |
| Lucide React    | Icons                         |
| React Hook Form | Form state management         |
| Zod             | Schema validation             |
| TanStack Query  | API data fetching and caching |
| Zustand         | Client-side builder state     |
| dnd-kit         | Drag-and-drop interactions    |
| Recharts        | Analytics charts              |

### Frontend responsibilities

- Public marketing website.
- Authentication screens.
- Organization dashboard.
- Event creation workflow.
- Landing page builder.
- Registration form builder.
- Public event pages.
- Participant management.
- Analytics.
- Admin panel.

## 2.2 Backend

| Technology        | Purpose                       |
| ----------------- | ----------------------------- |
| NestJS            | Backend application framework |
| TypeScript        | Backend type safety           |
| Node.js           | Runtime                       |
| Prisma ORM        | Database access               |
| PostgreSQL        | Primary database              |
| REST API          | Client-server communication   |
| Swagger / OpenAPI | API documentation             |

### Backend responsibilities

- Authentication and authorization.
- Organization management.
- Event management.
- Landing page configuration.
- Registration form configuration.
- Ticket management.
- Participant registration.
- Capacity enforcement.
- Digital ticket generation.
- QR verification.
- Analytics.
- Administrative operations.

## 2.3 Database

**PostgreSQL** will be the primary database.

Prisma will manage:

- Database schema.
- Relationships.
- Migrations.
- Queries.
- Transactions.
- Type-safe database operations.

## 2.4 File Storage

Use Cloudinary or an equivalent managed object-storage service.

Storage responsibilities:

- Organization logos.
- Event banners.
- Event images.
- Speaker images.
- Sponsor logos.
- Registration attachments.

Uploaded files must be validated for size, format, and ownership.

## 2.5 Email Service

Use Resend or an equivalent transactional email provider.

Email responsibilities:

- Email verification.
- Password reset.
- Registration confirmation.
- Event reminders.
- Event cancellation.
- Team invitations.
- Waitlist notifications.

## 2.6 Additional Libraries

| Library                  | Purpose              |
| ------------------------ | -------------------- |
| date-fns                 | Date manipulation    |
| date-fns-tz              | Timezone handling    |
| qrcode                   | QR code generation   |
| PDF generation library   | Downloadable tickets |
| PapaParse                | CSV processing       |
| class-variance-authority | Component variants   |
| Sonner                   | Toast notifications  |
| @nestjs/throttler        | API rate limiting    |

Library selection may be adjusted during implementation if a better-supported alternative is justified.

---

# 3. SYSTEM ARCHITECTURE

## 3.1 Architecture Style

GATHER will initially use a modular monolithic backend architecture.

This means:

- One backend application.
- Clearly separated feature modules.
- One primary PostgreSQL database.
- Independent frontend application.
- Shared contracts and validation where practical.

Microservices are unnecessary for the initial product.

The modular architecture should make future extraction of independent services possible if actual scaling requirements justify it.

## 3.2 High-Level Architecture

```mermaid
flowchart TB
    U[Public Visitors]
    O[Organization Users]
    A[Platform Administrators]

    FE[Next.js Frontend]

    API[NestJS REST API]

    AUTH[Authentication Module]
    ORG[Organization Module]
    EVT[Event Module]
    LP[Landing Page Module]
    FORM[Form Builder Module]
    TKT[Ticket Module]
    REG[Registration Module]
    ANA[Analytics Module]
    ADM[Administration Module]

    DB[(PostgreSQL)]
    FILES[Cloudinary]
    EMAIL[Resend]
    PDF[PDF and QR Generator]

    U --> FE
    O --> FE
    A --> FE

    FE --> API

    API --> AUTH
    API --> ORG
    API --> EVT
    API --> LP
    API --> FORM
    API --> TKT
    API --> REG
    API --> ANA
    API --> ADM

    AUTH --> DB
    ORG --> DB
    EVT --> DB
    LP --> DB
    FORM --> DB
    TKT --> DB
    REG --> DB
    ANA --> DB
    ADM --> DB

    API --> FILES
    API --> EMAIL
    API --> PDF
```

## 3.3 Application Boundaries

### Public application

Responsible for:

- Homepage.
- Event discovery.
- Public event pages.
- Participant registration.
- Registration confirmation.
- Ticket access.

### Organization application

Responsible for:

- Organization dashboard.
- Event creation.
- Landing page builder.
- Form builder.
- Ticket management.
- Participant management.
- Analytics.
- Check-in.

### Admin application

Responsible for:

- Platform analytics.
- Organization management.
- Event moderation.
- Platform activity.
- Administrative settings.

All three experiences may share the same frontend codebase while maintaining separate route groups and authorization boundaries.

---

# 4. REPOSITORY STRUCTURE

## 4.1 Recommended Monorepo

Use a monorepo to maintain frontend, backend, and shared contracts together.

```text
gather/
│
├── apps/
│   │
│   ├── web/
│   │   ├── app/
│   │   │   ├── (public)/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── features/
│   │   │   │   ├── explore/
│   │   │   │   └── event/[slug]/
│   │   │   │
│   │   │   ├── (auth)/
│   │   │   │   ├── login/
│   │   │   │   ├── register/
│   │   │   │   ├── verify-email/
│   │   │   │   └── forgot-password/
│   │   │   │
│   │   │   ├── (organization)/
│   │   │   │   └── dashboard/
│   │   │   │       ├── page.tsx
│   │   │   │       ├── events/
│   │   │   │       ├── participants/
│   │   │   │       ├── analytics/
│   │   │   │       ├── check-in/
│   │   │   │       ├── team/
│   │   │   │       └── settings/
│   │   │   │
│   │   │   ├── (admin)/
│   │   │   │   └── admin/
│   │   │   │       ├── page.tsx
│   │   │   │       ├── organizations/
│   │   │   │       ├── events/
│   │   │   │       ├── reports/
│   │   │   │       └── settings/
│   │   │   │
│   │   │   ├── api/
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   │
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   ├── forms/
│   │   │   ├── tables/
│   │   │   ├── charts/
│   │   │   └── builders/
│   │   │
│   │   ├── features/
│   │   │   ├── authentication/
│   │   │   ├── organizations/
│   │   │   ├── events/
│   │   │   ├── landing-pages/
│   │   │   ├── form-builder/
│   │   │   ├── tickets/
│   │   │   ├── registrations/
│   │   │   ├── analytics/
│   │   │   ├── check-in/
│   │   │   └── administration/
│   │   │
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   └── public/
│   │
│   └── api/
│       ├── src/
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── users/
│       │   │   ├── organizations/
│       │   │   ├── events/
│       │   │   ├── landing-pages/
│       │   │   ├── form-builder/
│       │   │   ├── tickets/
│       │   │   ├── registrations/
│       │   │   ├── participants/
│       │   │   ├── analytics/
│       │   │   ├── check-in/
│       │   │   ├── notifications/
│       │   │   ├── team/
│       │   │   └── administration/
│       │   │
│       │   ├── common/
│       │   │   ├── decorators/
│       │   │   ├── guards/
│       │   │   ├── interceptors/
│       │   │   ├── filters/
│       │   │   ├── pipes/
│       │   │   └── utils/
│       │   │
│       │   ├── config/
│       │   ├── database/
│       │   ├── app.module.ts
│       │   └── main.ts
│       │
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts
│       │
│       └── test/
│
├── packages/
│   ├── shared/
│   │   ├── types/
│   │   ├── schemas/
│   │   ├── constants/
│   │   └── utils/
│   │
│   └── config/
│       ├── eslint/
│       └── typescript/
│
├── docs/
│   ├── REQUIREMENTS.md
│   ├── IMPLEMENTATION.md
│   ├── CHANGELOG.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_DOCUMENTATION.md
│   └── DECISIONS.md
│
├── .github/
│   └── workflows/
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── turbo.json
└── README.md
```

The exact structure may evolve as the implementation progresses. Feature-specific logic should remain organized by domain rather than being placed into oversized global folders.

---

# 5. DATABASE IMPLEMENTATION

## 5.1 Database Strategy

PostgreSQL will be the single source of truth for application data.

Prisma will handle schema management and database access.

The database must enforce:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Required fields.
- Valid relationships.
- Appropriate indexes.
- Transactional operations.

## 5.2 Core Entities

### Authentication and Organization

| Entity             | Responsibility                            |
| ------------------ | ----------------------------------------- |
| User               | User account and credentials              |
| Organization       | Organization profile                      |
| OrganizationMember | Organization membership                   |
| Session            | Authenticated session, if database-backed |
| VerificationToken  | Email verification                        |
| PasswordResetToken | Password recovery                         |

### Event Management

| Entity                  | Responsibility               |
| ----------------------- | ---------------------------- |
| Event                   | Event information            |
| EventMedia              | Event assets                 |
| LandingPage             | Page configuration           |
| LandingPageSection      | Section content and ordering |
| RegistrationForm        | Form configuration           |
| RegistrationField       | Field definitions            |
| RegistrationFieldOption | Selectable field options     |

### Tickets and Participants

| Entity               | Responsibility            |
| -------------------- | ------------------------- |
| TicketCategory       | Ticket configuration      |
| Registration         | Participant registration  |
| RegistrationResponse | Dynamic form answers      |
| DigitalTicket        | Ticket and QR information |
| CheckInRecord        | Attendance verification   |

### Advanced Features

| Entity        | Responsibility                |
| ------------- | ----------------------------- |
| WaitlistEntry | Waitlist                      |
| Notification  | Notifications                 |
| Report        | Event reports                 |
| ActivityLog   | Audit history                 |
| Invitation    | Organization team invitations |

## 5.3 Important Database Relationships

```mermaid
erDiagram
    ORGANIZATION ||--o{ ORGANIZATION_MEMBER : has
    USER ||--o{ ORGANIZATION_MEMBER : joins
    ORGANIZATION ||--o{ EVENT : owns

    EVENT ||--o| LANDING_PAGE : has
    LANDING_PAGE ||--o{ LANDING_PAGE_SECTION : contains

    EVENT ||--o| REGISTRATION_FORM : has
    REGISTRATION_FORM ||--o{ REGISTRATION_FIELD : contains
    REGISTRATION_FIELD ||--o{ REGISTRATION_FIELD_OPTION : has

    EVENT ||--o{ TICKET_CATEGORY : offers
    EVENT ||--o{ REGISTRATION : receives
    TICKET_CATEGORY ||--o{ REGISTRATION : selected

    REGISTRATION ||--o{ REGISTRATION_RESPONSE : contains
    REGISTRATION ||--o| DIGITAL_TICKET : receives
    REGISTRATION ||--o{ CHECK_IN_RECORD : records
```

## 5.4 Important Database Rules

1. Use UUID identifiers for primary entities.
2. Store timestamps consistently in UTC.
3. Store event timezone information separately.
4. Add indexes to frequently queried columns.
5. Use unique constraints for public event slugs.
6. Enforce organization ownership through relationships.
7. Store dynamic form responses in a structured format.
8. Preserve registration history when events are modified.
9. Avoid destructive deletion of records required for reporting.
10. Use transactions for operations affecting ticket availability.

## 5.5 Dynamic Form Data

Registration fields must be configurable.

Example form configuration:

```json
{
  "title": "Event Registration",
  "fields": [
    {
      "id": "field_full_name",
      "type": "TEXT",
      "label": "Full Name",
      "required": true,
      "position": 0
    },
    {
      "id": "field_email",
      "type": "EMAIL",
      "label": "Email Address",
      "required": true,
      "position": 1
    },
    {
      "id": "field_college",
      "type": "TEXT",
      "label": "College Name",
      "required": false,
      "position": 2
    }
  ]
}
```

The actual database design should retain relational field definitions and store individual participant responses separately.

Do not rely exclusively on a single unstructured JSON object for the entire registration system.

---

# 6. AUTHENTICATION AND AUTHORIZATION

## 6.1 Authentication Strategy

The application shall use secure session-based authentication or another explicitly documented authentication strategy.

Recommended initial approach:

- Secure HTTP-only cookies.
- Password hashing.
- Session expiration.
- Refresh and session rotation where applicable.
- Email verification.
- Password reset tokens.
- Logout and session invalidation.

The exact authentication implementation must be chosen before the authentication phase begins.

## 6.2 Role-Based Access Control

Initial roles:

```text
PLATFORM_ADMIN
ORGANIZATION_OWNER
ORGANIZATION_MEMBER
```

Organization member permissions should be independently configurable.

## 6.3 Authorization Layers

Authorization must be enforced at multiple levels.

### Frontend

- Protect dashboard routes.
- Hide unauthorized actions.
- Display appropriate access errors.

### Backend

- Verify authentication.
- Verify user role.
- Verify organization membership.
- Verify resource ownership.
- Verify action permissions.

### Database

- Enforce relational ownership.
- Use constraints and transactions.
- Consider PostgreSQL Row-Level Security if it materially strengthens the selected architecture.

Frontend route protection alone must never be considered sufficient security.

---

# 7. BACKEND MODULE IMPLEMENTATION

Each backend module should have a clearly defined responsibility.

## 7.1 Authentication Module

Responsibilities:

- Organization registration.
- Login.
- Logout.
- Email verification.
- Password reset.
- Session management.
- Authentication guards.

## 7.2 Organization Module

Responsibilities:

- Organization profile.
- Logo management.
- Organization settings.
- Team membership.
- Member invitations.
- Role management.

## 7.3 Event Module

Responsibilities:

- Event creation.
- Event updates.
- Event retrieval.
- Event cancellation.
- Event publishing.
- Event unpublishing.
- Public event retrieval.

## 7.4 Landing Page Module

Responsibilities:

- Template management.
- Landing page creation.
- Section management.
- Section ordering.
- Content customization.
- Page preview data.
- Public page rendering data.

## 7.5 Form Builder Module

Responsibilities:

- Form creation.
- Field creation.
- Field updates.
- Field removal.
- Field ordering.
- Field validation configuration.
- Public form retrieval.

## 7.6 Ticket Module

Responsibilities:

- Ticket creation.
- Ticket modification.
- Ticket availability.
- Capacity calculation.
- Registration window validation.
- Sold-out status.

## 7.7 Registration Module

Responsibilities:

- Registration validation.
- Capacity enforcement.
- Registration creation.
- Registration ID generation.
- Dynamic response storage.
- Registration confirmation.
- Duplicate submission protection.

## 7.8 Analytics Module

Responsibilities:

- Organization statistics.
- Event statistics.
- Registration trends.
- Ticket distribution.
- Capacity utilization.
- CSV export data.

## 7.9 Administration Module

Responsibilities:

- Platform statistics.
- Organization management.
- Organization activation.
- Organization deactivation.
- Event moderation.
- Report management.
- Administrative audit records.

---

# 8. API DESIGN

## 8.1 API Standards

The backend shall expose RESTful endpoints.

Base URL:

```text
/api/v1
```

Requirements:

- Consistent endpoint naming.
- HTTP status codes.
- Request validation.
- Response serialization.
- Pagination.
- Filtering.
- Sorting.
- Authentication guards.
- Authorization guards.
- API documentation.

## 8.2 Authentication Endpoints

```text
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/resend-verification
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
GET    /api/v1/auth/me
```

## 8.3 Organization Endpoints

```text
GET    /api/v1/organizations/me
PATCH  /api/v1/organizations/me
POST   /api/v1/organizations/me/logo
GET    /api/v1/organizations/me/members
POST   /api/v1/organizations/me/invitations
PATCH  /api/v1/organizations/me/members/:memberId
DELETE /api/v1/organizations/me/members/:memberId
```

## 8.4 Event Endpoints

```text
POST   /api/v1/events
GET    /api/v1/events
GET    /api/v1/events/:eventId
PATCH  /api/v1/events/:eventId
DELETE /api/v1/events/:eventId

POST   /api/v1/events/:eventId/publish
POST   /api/v1/events/:eventId/unpublish
POST   /api/v1/events/:eventId/cancel
```

## 8.5 Landing Page Endpoints

```text
GET    /api/v1/events/:eventId/landing-page
PUT    /api/v1/events/:eventId/landing-page
POST   /api/v1/events/:eventId/landing-page/sections
PATCH  /api/v1/events/:eventId/landing-page/sections/:sectionId
DELETE /api/v1/events/:eventId/landing-page/sections/:sectionId
PATCH  /api/v1/events/:eventId/landing-page/sections/reorder
```

## 8.6 Registration Form Endpoints

```text
GET    /api/v1/events/:eventId/form
PUT    /api/v1/events/:eventId/form

POST   /api/v1/events/:eventId/form/fields
PATCH  /api/v1/events/:eventId/form/fields/:fieldId
DELETE /api/v1/events/:eventId/form/fields/:fieldId
PATCH  /api/v1/events/:eventId/form/fields/reorder
```

## 8.7 Ticket Endpoints

```text
GET    /api/v1/events/:eventId/tickets
POST   /api/v1/events/:eventId/tickets
PATCH  /api/v1/events/:eventId/tickets/:ticketId
DELETE /api/v1/events/:eventId/tickets/:ticketId
```

## 8.8 Public Event and Registration Endpoints

```text
GET    /api/v1/public/events
GET    /api/v1/public/events/:slug
GET    /api/v1/public/events/:slug/tickets
GET    /api/v1/public/events/:slug/form

POST   /api/v1/public/events/:slug/register
GET    /api/v1/public/registrations/:registrationId
GET    /api/v1/public/registrations/:registrationId/ticket
```

Public registration retrieval must use a secure access mechanism. A registration ID alone must not be treated as authorization to access private participant information.

## 8.9 Participant Endpoints

```text
GET    /api/v1/events/:eventId/registrations
GET    /api/v1/events/:eventId/registrations/:registrationId
GET    /api/v1/events/:eventId/registrations/export
PATCH  /api/v1/events/:eventId/registrations/:registrationId
```

## 8.10 Analytics Endpoints

```text
GET    /api/v1/analytics/organization
GET    /api/v1/events/:eventId/analytics
GET    /api/v1/events/:eventId/analytics/registrations
GET    /api/v1/events/:eventId/analytics/tickets
```

## 8.11 Check-in Endpoints

```text
POST   /api/v1/events/:eventId/check-in/verify
POST   /api/v1/events/:eventId/check-in
GET    /api/v1/events/:eventId/check-in
```

## 8.12 Admin Endpoints

```text
GET    /api/v1/admin/dashboard
GET    /api/v1/admin/organizations
GET    /api/v1/admin/organizations/:organizationId
PATCH  /api/v1/admin/organizations/:organizationId/status

GET    /api/v1/admin/events
GET    /api/v1/admin/reports
POST   /api/v1/admin/events/:eventId/moderate
GET    /api/v1/admin/activity
```

These endpoints are an initial API contract proposal. Exact request schemas, response schemas, status codes, and permissions must be documented in `API_DOCUMENTATION.md`.

---

# 9. CRITICAL WORKFLOW IMPLEMENTATION

## 9.1 Event Creation Lifecycle

```mermaid
flowchart TD
    A[Create Event] --> B[Basic Information]
    B --> C[Location Details]
    C --> D[Upload Media]
    D --> E[Configure Tickets]
    E --> F[Review]
    F --> G{Valid?}
    G -->|No| B
    G -->|Yes| H[Save Draft]
    H --> I[Event Dashboard]
    I --> J[Build Landing Page]
    J --> K[Configure Registration Form]
    K --> L[Preview]
    L --> M[Publish]
```

The system must preserve the event's draft state until the organizer explicitly publishes it.

## 9.2 Registration Lifecycle

```mermaid
flowchart TD
    A[Visitor Opens Event] --> B{Event Published?}
    B -->|No| X[Unavailable]
    B -->|Yes| C[View Event]
    C --> D[Select Ticket]
    D --> E[Validate Ticket Availability]
    E -->|Unavailable| Y[Show Sold Out]
    E -->|Available| F[Complete Form]
    F --> G[Server Validation]
    G -->|Invalid| F
    G -->|Valid| H[Capacity-Safe Registration]
    H --> I[Create Registration]
    I --> J[Generate Registration ID]
    J --> K[Generate Digital Ticket]
    K --> L[Send Confirmation]
    L --> M[Confirmation Page]
```

## 9.3 Ticket Capacity Integrity

This is a critical engineering requirement.

The system must prevent overselling during simultaneous registration requests.

Recommended approach:

1. Validate the event and ticket category.
2. Validate registration dates.
3. Begin a database transaction.
4. Lock or atomically update the relevant capacity record.
5. Verify available capacity.
6. Create the registration.
7. Update registration counts if stored.
8. Commit the transaction.

If any operation fails, the transaction must roll back.

Use PostgreSQL concurrency-safe operations instead of relying on frontend checks or simple read-then-write logic.

## 9.4 Duplicate Registration Protection

Registration requests should use an idempotency mechanism.

The backend should:

- Accept a unique idempotency key for a submission.
- Associate it with the intended registration operation.
- Return the existing result for a repeated request with the same key.
- Avoid creating duplicate registrations after network retries.

Any separate duplicate-participant policy must be explicitly configured.

## 9.5 QR Ticket Verification

The QR code should contain an opaque, non-sensitive reference or signed verification token.

The backend must:

1. Validate the token.
2. Find the corresponding registration.
3. Verify event association.
4. Check registration eligibility.
5. Verify existing check-in status.
6. Record the check-in atomically.
7. Return a clear verification result.

A QR code must not expose sensitive participant details directly.

---

# 10. FRONTEND IMPLEMENTATION

## 10.1 Design System Integration

The frontend must follow `DESIGN.md`.

The design system shall be implemented before developing complex screens.

It must define:

- Color tokens.
- Typography.
- Spacing.
- Border radius.
- Shadows.
- Buttons.
- Form controls.
- Cards.
- Tables.
- Navigation.
- Dialogs.
- Status indicators.
- Responsive breakpoints.

Do not introduce a separate visual identity for the admin dashboard or event builder.

## 10.2 Component Architecture

Use three component levels.

### UI Components

Examples:

- Button.
- Input.
- Select.
- Checkbox.
- Dialog.
- Badge.
- Tooltip.
- Dropdown.

### Shared Application Components

Examples:

- Dashboard sidebar.
- Header.
- Breadcrumbs.
- Data table.
- Metric card.
- Page header.
- Empty state.
- Loading skeleton.

### Feature Components

Examples:

- Event creation wizard.
- Landing page editor.
- Registration form canvas.
- Ticket configuration panel.
- Participant table.
- QR scanner.
- Analytics charts.

## 10.3 Landing Page Builder Architecture

The builder should maintain an internal page configuration.

Example:

```json
{
  "template": "EDITORIAL",
  "sections": [
    {
      "id": "section_1",
      "type": "HERO",
      "order": 0,
      "visible": true,
      "content": {
        "title": "National Technology Summit 2027",
        "subtitle": "Explore the future of technology"
      }
    },
    {
      "id": "section_2",
      "type": "ABOUT",
      "order": 1,
      "visible": true,
      "content": {
        "description": "A gathering of technology innovators."
      }
    }
  ],
  "theme": {
    "primaryColor": "#17191C",
    "backgroundColor": "#FFFFFF"
  }
}
```

Implementation principles:

- Use a defined section type registry.
- Validate section configuration.
- Keep editable content separate from rendering components.
- Maintain stable section IDs.
- Support section ordering.
- Support undo/redo as an enhancement.
- Provide live preview.
- Persist changes safely.
- Render public pages from validated configuration.

Do not allow arbitrary HTML or JavaScript execution from organizer-provided content.

## 10.4 Dynamic Form Builder Architecture

The form builder shall use a field registry.

Example:

```typescript
type FieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'EMAIL'
  | 'PHONE'
  | 'NUMBER'
  | 'DROPDOWN'
  | 'RADIO'
  | 'CHECKBOX'
  | 'DATE'
  | 'FILE';
```

Each field configuration should define:

- Unique ID.
- Field type.
- Label.
- Placeholder.
- Required status.
- Display order.
- Validation rules.
- Field options, if applicable.

The same configuration must power:

1. Form builder.
2. Form preview.
3. Public registration form.
4. Server-side submission validation.

The backend must never trust client-provided validation rules without verifying them against the saved event form configuration.

---

# 11. FILE UPLOAD IMPLEMENTATION

## 11.1 Upload Workflow

1. User selects a file.
2. Frontend validates file type and size.
3. Backend authorizes the upload.
4. Backend validates the file.
5. File is uploaded to the storage provider.
6. File metadata is stored.
7. The application references the stored asset.

## 11.2 Upload Security

- Allow only approved file types.
- Enforce file-size limits.
- Verify actual file content where practical.
- Prevent executable uploads.
- Restrict file access appropriately.
- Associate files with their owners.
- Prevent unauthorized file replacement.
- Avoid exposing private registration attachments publicly.

Exact file limits must be finalized before implementation.

---

# 12. EMAIL AND NOTIFICATION IMPLEMENTATION

## 12.1 Email Templates

Create reusable templates for:

- Organization verification.
- Password reset.
- Registration confirmation.
- Event reminder.
- Event cancellation.
- Team invitation.
- Waitlist notification.

## 12.2 Email Reliability

Email delivery must not compromise successful registration creation.

Recommended workflow:

1. Create registration in the database.
2. Commit the transaction.
3. Create an email delivery job or durable outbox record.
4. Process email asynchronously.
5. Record delivery attempts.
6. Retry temporary failures.
7. Expose delivery status where appropriate.

Do not roll back a valid registration merely because an email provider is temporarily unavailable.

## 12.3 Notification Center

The notification system should distinguish:

- Unread notifications.
- Read notifications.
- Notification type.
- Creation time.
- Related event.

---

# 13. ANALYTICS IMPLEMENTATION

## 13.1 Organization Analytics

Calculate:

- Total events.
- Published events.
- Upcoming events.
- Total registrations.
- Registrations by event.
- Registration trends.

## 13.2 Event Analytics

Calculate:

- Total registrations.
- Registrations by ticket.
- Remaining capacity.
- Daily registration trends.
- Capacity utilization.
- Check-in totals.

## 13.3 Implementation Rules

- Aggregate data in the backend.
- Enforce organization ownership.
- Use pagination for large datasets.
- Avoid fetching all participant records to calculate simple statistics.
- Use indexed queries.
- Use caching only where justified.
- Ensure dashboard totals are consistent with actual registrations.

---

# 14. TESTING STRATEGY

Testing must cover both functional behavior and critical security boundaries.

## 14.1 Unit Testing

Test:

- Authentication services.
- Organization permissions.
- Event validation.
- Landing page configuration.
- Form field validation.
- Ticket availability.
- Registration business logic.
- QR verification.
- Analytics calculations.

## 14.2 Integration Testing

Test:

- Registration and authentication.
- Event creation and database persistence.
- Landing page configuration persistence.
- Dynamic form submission.
- Ticket capacity enforcement.
- Email job creation.
- CSV export.
- Admin moderation.

## 14.3 End-to-End Testing

Important user journeys:

1. Organization registration and login.
2. Event creation.
3. Landing page building.
4. Registration form configuration.
5. Event publishing.
6. Public event browsing.
7. Participant registration.
8. Ticket generation.
9. Participant management.
10. QR check-in.
11. Admin organization management.
12. Event moderation.

## 14.4 Security Testing

Test:

- Unauthenticated access.
- Cross-organization resource access.
- Privilege escalation.
- Unauthorized admin operations.
- Invalid input handling.
- Upload validation.
- Rate limiting.
- Registration replay.
- Capacity race conditions.
- Public registration information exposure.

## 14.5 Capacity Concurrency Testing

Simulate multiple participants registering simultaneously for a nearly sold-out ticket category.

Acceptance criteria:

- Successful registrations never exceed capacity.
- Failed registrations do not leave incorrect capacity counts.
- Duplicate idempotent requests do not create additional registrations.
- Database records remain consistent.

---

# 15. DEVELOPMENT PHASES

The following sequence is the official proposed implementation roadmap.

## Phase 00 — Project Foundation

Scope:

- Initialize monorepo.
- Configure Next.js.
- Configure NestJS.
- Configure TypeScript.
- Configure PostgreSQL.
- Configure Prisma.
- Set up shared packages.
- Configure linting and formatting.
- Create environment templates.
- Establish Git workflow.

Deliverables:

- Working frontend.
- Working backend.
- Database connectivity.
- Initial repository structure.
- Development instructions.

## Phase 01 — Design System and Application Shell

Scope:

- Implement DESIGN.md tokens.
- Typography.
- Buttons.
- Inputs.
- Cards.
- Dialogs.
- Tables.
- Navigation.
- Responsive application shell.
- Public website layout.
- Organization dashboard shell.
- Admin dashboard shell.

Deliverables:

- Reusable component library.
- Consistent application navigation.
- Responsive layouts.

## Phase 02 — Authentication and Organizations

Scope:

- Organization registration.
- Login and logout.
- Password hashing.
- Email verification.
- Password reset.
- Session management.
- Organization profile.
- Organization authorization.
- Multi-tenant isolation.

Deliverables:

- Functional authentication.
- Protected organization dashboard.
- Secure organization resource access.

## Phase 03 — Event Management

Scope:

- Event creation.
- Event editing.
- Event listing.
- Event details.
- Online/offline event support.
- Event media.
- Draft management.
- Event cancellation.

Deliverables:

- Complete event lifecycle.
- Organization event dashboard.

## Phase 04 — Landing Page Builder

Scope:

- Template selection.
- Section registry.
- Section creation.
- Section editing.
- Section deletion.
- Section reordering.
- Appearance customization.
- Live preview.
- Responsive preview.
- Configuration persistence.

Deliverables:

- Functional no-code landing page builder.
- Public-ready event page configuration.

## Phase 05 — Dynamic Form Builder

Scope:

- Field registry.
- All mandatory field types.
- Field configuration.
- Field options.
- Required/optional fields.
- Validation rules.
- Field reordering.
- Form preview.
- File upload field.

Deliverables:

- Functional dynamic form builder.
- Reusable public form renderer.

## Phase 06 — Ticket and Capacity Management

Scope:

- Ticket categories.
- Ticket editing.
- Ticket quantities.
- Registration windows.
- Event capacity.
- Remaining capacity.
- Sold-out states.
- Server-side capacity enforcement.

Deliverables:

- Complete free-ticket management.
- Reliable capacity calculations.

## Phase 07 — Publishing and Public Event Pages

Scope:

- Unique event slugs.
- Public event routes.
- Published/unpublished status.
- Public event details.
- Dynamic landing page rendering.
- SEO metadata.
- Registration availability states.

Deliverables:

- Public event website.
- Event publishing workflow.

## Phase 08 — Participant Registration

Scope:

- Ticket selection.
- Dynamic form rendering.
- Submission validation.
- Registration creation.
- Capacity-safe transactions.
- Idempotency.
- Registration IDs.
- Confirmation screen.
- Confirmation email.

Deliverables:

- Complete public registration journey.

## Phase 09 — Participant Management and Analytics

Scope:

- Participant table.
- Search.
- Filtering.
- Sorting.
- Pagination.
- Participant details.
- CSV export.
- Registration statistics.
- Ticket distribution.
- Registration-over-time charts.

Deliverables:

- Functional event management dashboard.
- Participant analytics.

## Phase 10 — Digital Tickets and QR Check-in

Scope:

- QR generation.
- PDF ticket generation.
- Secure ticket access.
- QR verification.
- Manual check-in.
- Duplicate check-in prevention.
- Attendance statistics.

Deliverables:

- Downloadable tickets.
- Functional attendee check-in.

## Phase 11 — Platform Administration

Scope:

- Admin authentication.
- Admin dashboard.
- Organization listing.
- Organization details.
- Activation/deactivation.
- Event listing.
- Event moderation.
- Report management.
- Administrative activity records.

Deliverables:

- Functional platform administration panel.

## Phase 12 — Additional Product Enhancements

Scope:

- Multiple templates.
- Advanced landing page editor.
- Waitlist.
- Registration cancellation.
- Team management.
- Notifications.
- Activity logs.
- Event discovery.
- Social sharing.
- Advanced form behavior.

Deliverables:

- Extended SaaS capabilities.

## Phase 13 — Quality Assurance and Security

Scope:

- Unit tests.
- Integration tests.
- End-to-end tests.
- Authorization testing.
- Capacity concurrency testing.
- Performance testing.
- Security audit.
- Responsive UI testing.
- Accessibility review.
- Bug fixing.

Deliverables:

- Verified release candidate.

## Phase 14 — Production Deployment

Scope:

- Production database.
- Production environment variables.
- Frontend deployment.
- Backend deployment.
- File storage configuration.
- Email provider configuration.
- Domain and HTTPS.
- Monitoring.
- Error logging.
- Production smoke testing.

Deliverables:

- Production-ready application.
- Deployment documentation.
- Final release.

---

# 16. ENVIRONMENT CONFIGURATION

## 16.1 Environment Files

Use:

```text
.env
.env.example
```

Never commit actual secrets.

## 16.2 Proposed Environment Variables

```env
# Application
NODE_ENV=development
APP_URL=http://localhost:3000
API_URL=http://localhost:4000
API_PREFIX=/api/v1

# Database
DATABASE_URL=

# Authentication
AUTH_SECRET=
SESSION_SECRET=

# Email
RESEND_API_KEY=
EMAIL_FROM=

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Admin bootstrap
INITIAL_ADMIN_EMAIL=
INITIAL_ADMIN_PASSWORD=
```

Additional variables may be introduced when required.

Never expose backend-only secrets through frontend environment variables.

---

# 17. DEPLOYMENT ARCHITECTURE

## 17.1 Recommended Initial Deployment

| Component      | Proposed Platform |
| -------------- | ----------------- |
| Frontend       | Vercel            |
| Backend        | Render            |
| PostgreSQL     | Neon              |
| File Storage   | Cloudinary        |
| Email          | Resend            |
| Source Control | GitHub            |

These are recommended hosting choices, not fixed requirements.

## 17.2 Deployment Responsibilities

### Frontend

- Production build.
- Environment configuration.
- API connectivity.
- Domain configuration.
- HTTPS.
- Deployment verification.

### Backend

- Production build.
- Database connectivity.
- Prisma client generation.
- Database migrations.
- CORS configuration.
- Environment secrets.
- Health endpoint.
- Logging.

### Database

- Production database provisioning.
- Migration execution.
- Backup strategy.
- Connection pooling.
- Database access restrictions.

## 17.3 Deployment Safety

- Never apply destructive migrations without reviewing their impact.
- Never expose production secrets in logs.
- Never use development authentication shortcuts in production.
- Never run test data scripts against production unintentionally.
- Verify database migrations before deployment.
- Run smoke tests after deployment.

---

# 18. GIT AND DEVELOPMENT WORKFLOW

## 18.1 Branching Strategy

Recommended branches:

```text
main
develop
feature/authentication
feature/event-management
feature/landing-page-builder
feature/form-builder
feature/registration
feature/admin-panel
fix/...
```

For a solo developer, a simpler `main` plus feature branches workflow is acceptable.

## 18.2 Commit Convention

Use meaningful commit messages.

Examples:

```text
feat(auth): implement organization registration
feat(events): add event creation workflow
feat(builder): implement landing page section editor
feat(forms): add dynamic field configuration
feat(registration): implement participant registration
feat(tickets): enforce ticket capacity
fix(auth): resolve session validation issue
test(registration): add capacity concurrency tests
docs: update implementation documentation
```

## 18.3 Code Quality

Before merging significant changes:

- Run TypeScript checks.
- Run lint.
- Run relevant tests.
- Run production build.
- Review database migrations.
- Verify authorization.
- Update documentation.

---

# 19. DOCUMENTATION REQUIREMENTS

Maintain the following documents.

| Document             | Responsibility                      |
| -------------------- | ----------------------------------- |
| README.md            | Project introduction and setup      |
| REQUIREMENTS.md      | Complete functional requirements    |
| IMPLEMENTATION.md    | Technical implementation plan       |
| CHANGELOG.md         | Version history                     |
| DESIGN.md            | UI/UX design system                 |
| ARCHITECTURE.md      | System architecture                 |
| DATABASE_SCHEMA.md   | Database entities and relationships |
| API_DOCUMENTATION.md | API endpoints and contracts         |
| DECISIONS.md         | Technical decisions and reasoning   |
| STATUS.md            | Current implementation progress     |
| TESTING.md           | Test strategy and execution         |

Documentation must be updated as implementation decisions and features evolve.

---

# 20. DEFINITION OF DONE

A module is considered complete only when:

1. Its frontend screens are implemented.
2. Its backend APIs are implemented.
3. Its database relationships are correct.
4. Input validation works.
5. Authorization is enforced.
6. Loading states work.
7. Empty states work.
8. Error states work.
9. Success states work.
10. Relevant automated tests pass.
11. Responsive behavior is verified.
12. Documentation is updated.

A visually complete screen without functional backend integration is not considered an implemented module.

Similarly, a working API without the corresponding user experience is not considered a complete user-facing feature.

---

# 21. RELEASE ACCEPTANCE CHECKLIST

## Foundation

- [ ] Monorepo configured.
- [ ] Frontend builds successfully.
- [ ] Backend builds successfully.
- [ ] Database connection verified.
- [ ] Migrations configured.
- [ ] Environment configuration documented.

## Core Modules

- [ ] Organization authentication.
- [ ] Organization dashboard.
- [ ] Event creation.
- [ ] Landing page builder.
- [ ] Dynamic form builder.
- [ ] Ticket management.
- [ ] Publishing.
- [ ] Participant registration.
- [ ] Event management dashboard.

## Bonus Modules

- [ ] Multiple landing page templates.
- [ ] Drag-and-drop section reordering.
- [ ] Multiple event images.
- [ ] Promotional video links.
- [ ] File upload form fields.
- [ ] Custom validation.
- [ ] Downloadable PDF tickets.
- [ ] QR code generation.
- [ ] Registration analytics charts.
- [ ] Admin panel.
- [ ] Organization activation/deactivation.
- [ ] Event moderation.
- [ ] Confirmation emails.

## Additional Enhancements

- [ ] QR check-in.
- [ ] Waitlist.
- [ ] Registration cancellation.
- [ ] Team management.
- [ ] Notification center.
- [ ] Activity logs.
- [ ] Event discovery.
- [ ] Social sharing.

## Production

- [ ] Security review.
- [ ] Automated tests.
- [ ] Production database.
- [ ] Production email configuration.
- [ ] File storage configured.
- [ ] Frontend deployed.
- [ ] Backend deployed.
- [ ] HTTPS verified.
- [ ] Production smoke tests passed.

---

# 22. FINAL IMPLEMENTATION PRINCIPLE

GATHER must be implemented as a cohesive software product.

The nine mandatory core modules take precedence over bonus features.

The landing page builder, dynamic form builder, and registration workflow require particular engineering attention because they form the central product experience.

The implementation must prioritize:

**Correctness → Security → Functional Completeness → User Experience → Performance → Additional Enhancements.**

Do not mark a feature complete simply because its screen exists.

Every feature must be connected to its required backend operations, database relationships, authorization rules, validation, and relevant tests.

The final result should be a maintainable, demonstrable, production-oriented SaaS application that can serve real event organizers and participants.

---

**Document End**

Document: `IMPLEMENTATION.md`  
Project: GATHER  
Version: 1.0.0  
Status: Proposed Technical Baseline

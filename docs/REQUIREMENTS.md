# REQUIREMENTS.md

# Event Management & Registration Platform

**Document Type:** Software Requirements Specification (SRS)  
**Project Name:** GATHER (Working Name)  
**Version:** 1.0.0  
**Status:** Initial Requirements Baseline  
**Reference:** Addon Shareware Private Limited — Hiring Assignment, December 8, 2026

---

# 1. Project Overview

## 1.1 Purpose

GATHER is a full-stack Event Management and Registration SaaS platform that enables organizations to create, customize, publish, and manage events through a centralized application.

Organizations can independently manage their events, build customizable public event landing pages without writing code, configure dynamic registration forms, manage free ticket categories, collect participant registrations, and monitor event performance.

The platform also provides a dedicated administration panel for platform owners to manage organizations, monitor events, and moderate inappropriate content.

The system is intended to be a complete, production-oriented event management solution rather than a basic event registration website.

## 1.2 Product Vision

Provide a centralized platform where anyone can organize professional events without requiring technical knowledge or building a separate website.

The platform should simplify the complete event lifecycle:

1. Organization registration.
2. Event creation.
3. Landing page customization.
4. Registration form configuration.
5. Ticket and capacity management.
6. Event publishing.
7. Participant registration.
8. Participant management.
9. Analytics and reporting.
10. Event-day attendee check-in.

## 1.3 Project Objectives

- Provide secure organization registration and authentication.
- Support multiple independent organizations.
- Allow organizations to manage their own events.
- Provide a visual, no-code event landing page builder.
- Provide a configurable registration form builder.
- Support multiple free ticket categories.
- Publish publicly accessible event pages.
- Collect and manage participant registrations.
- Generate unique registration IDs and QR tickets.
- Provide event-level analytics and reporting.
- Provide a platform administration panel.
- Deliver a responsive and intuitive user experience.
- Maintain secure, reliable, and maintainable application architecture.

## 1.4 Scope

The project includes:

| Scope                                  | Priority                     |
| -------------------------------------- | ---------------------------- |
| Modules 1–9 from the hiring assignment | Mandatory Core               |
| Module 10 — Platform Admin Panel       | Bonus                        |
| Module 11 — UI/UX                      | Mandatory across all modules |
| Additional advanced SaaS features      | Product Enhancement          |

All registrations and ticket categories are free. No payment gateway is required.

---

# 2. User Roles and Permissions

The application supports the following user roles.

## 2.1 Public Visitor

An unauthenticated visitor who can:

- Browse public events.
- View event information.
- View event schedules and speakers.
- View available ticket categories.
- View remaining capacity.
- Submit event registration forms.
- Receive registration confirmation.
- View registration confirmation details.
- Download their digital ticket.
- Access their QR code.
- Join an available waitlist, if enabled.

Public visitors cannot access organization dashboards or administrative functionality.

## 2.2 Organization Owner

An authenticated organization account responsible for managing its organization.

Permissions:

- Manage organization profile.
- Upload and update organization logo.
- Manage organization description and contact information.
- Create and manage events.
- Customize event landing pages.
- Configure registration forms.
- Manage ticket categories.
- Publish and unpublish events.
- View participants.
- Export registration data.
- View event analytics.
- Manage team members.
- Configure organization settings.

An organization owner must only access resources belonging to their organization.

## 2.3 Organization Team Member

An invited user who can access an organization's resources according to assigned permissions.

Potential permissions:

- View events.
- Create and edit events.
- Manage landing pages.
- Manage registration forms.
- View participants.
- Manage check-ins.
- View analytics.
- Export participant data.

The platform must support role-based permissions and restrict unauthorized operations.

## 2.4 Platform Administrator

A platform-level user with administrative privileges.

Permissions:

- View all organizations.
- View all events.
- View platform-wide registrations.
- Activate organizations.
- Deactivate organizations.
- Review reported events.
- Moderate inappropriate events.
- Monitor platform analytics.
- View platform activity logs.

Platform administrators operate independently of organization accounts.

---

# 3. Functional Requirements

# MODULE 01 — Organization Registration & Authentication

**Priority:** CORE

## 3.1 Organization Registration

The system shall allow new organizations to register.

Required registration information:

| Field             | Requirement           |
| ----------------- | --------------------- |
| Organization Name | Required              |
| Email Address     | Required, valid email |
| Phone Number      | Required              |
| Password          | Required              |
| Confirm Password  | Required              |
| Organization Logo | Optional image upload |
| Description       | Optional              |

### Functional Requirements

- FR-001: The system shall provide an organization registration page.
- FR-002: The system shall validate all required registration fields.
- FR-003: The system shall enforce unique organization email addresses.
- FR-004: The system shall validate email and phone formats.
- FR-005: The system shall securely hash user passwords.
- FR-006: The system shall support organization logo uploads.
- FR-007: The system shall create an organization account after successful registration.
- FR-008: The system shall support email verification.
- FR-009: The system shall prevent unverified accounts from accessing restricted functionality according to the authentication policy.

## 3.2 Login and Logout

- FR-010: Organizations shall be able to log in using their credentials.
- FR-011: The system shall validate authentication credentials.
- FR-012: The system shall establish a secure authenticated session.
- FR-013: Organizations shall be able to log out.
- FR-014: Protected routes shall require authentication.
- FR-015: The system shall provide appropriate authentication error messages.

## 3.3 Organization Isolation

- FR-016: Each organization shall have its own dashboard.
- FR-017: Each organization shall only access its own events.
- FR-018: Each organization shall only access its own registrations.
- FR-019: Each organization shall only modify its own resources.
- FR-020: Organization ownership shall be verified on the server for every protected resource operation.

**Security requirement:** Hiding another organization's resources in the frontend is insufficient. Authorization must be enforced server-side.

---

# MODULE 02 — Organization Dashboard

**Priority:** CORE

## 4.1 Dashboard Overview

After authentication, the organization shall be redirected to its dashboard.

The dashboard shall display:

- Total events created.
- Total active events.
- Total registrations.
- Upcoming events.
- Past events.
- Recent registrations.
- Quick event creation action.

### Functional Requirements

- FR-021: Display total events created by the organization.
- FR-022: Display active event count.
- FR-023: Display total registrations across the organization's events.
- FR-024: Display upcoming events.
- FR-025: Display past events.
- FR-026: Display recent participant registrations.
- FR-027: Provide a quick action to create an event.
- FR-028: Allow navigation to individual event management pages.
- FR-029: Display meaningful empty states when no events or registrations exist.

## 4.2 Dashboard Analytics

The dashboard should provide:

- Registration trends.
- Event activity.
- Upcoming event summaries.
- Recent organization activity.

Analytics must only contain information belonging to the authenticated organization.

---

# MODULE 03 — Event Creation

**Priority:** CORE

## 5.1 Event Information

Organizations shall be able to create events using a structured creation workflow.

### Basic Information

| Field       | Requirement |
| ----------- | ----------- |
| Event Name  | Required    |
| Description | Required    |
| Category    | Required    |
| Event Date  | Required    |
| Start Time  | Required    |
| End Time    | Required    |

### Location Information

The system shall support:

- Online events.
- Offline events.

Offline event fields:

- Venue Name.
- Address.
- City.
- State.
- Country.

Online event fields:

- Meeting URL.
- Online event information.

### Organizer Information

- Organizer Name.
- Contact Email.
- Contact Phone.

## 5.2 Event Media

The system shall support:

- Event Banner.
- Event Logo.

### Bonus Media Features

- Multiple event images.
- Promotional video URL.

## 5.3 Functional Requirements

- FR-030: Organizations shall be able to create events.
- FR-031: Organizations shall provide all required event information.
- FR-032: The system shall validate event dates and times.
- FR-033: The system shall support online and offline event types.
- FR-034: The system shall support event banner uploads.
- FR-035: The system shall support event logo uploads.
- FR-036: The system shall allow events to be saved as drafts.
- FR-037: Organizations shall be able to edit their event details.
- FR-038: Organizations shall be able to cancel or delete events.
- FR-039: The system shall maintain event ownership.
- FR-040: The system shall support multiple event images and promotional video links as bonus capabilities.

---

# MODULE 04 — Landing Page Builder

**Priority:** CORE — MOST IMPORTANT MODULE

## 6.1 Purpose

The landing page builder shall allow organizations to create professional event websites without writing code.

Each event shall have its own customizable public landing page.

The builder must provide a visual editing experience with a live preview.

## 6.2 Templates

The system shall provide at least one ready-to-use landing page template.

Bonus requirement:

- Multiple selectable templates.

Planned templates:

1. Editorial Template.
2. Conference Template.
3. Creative Template.

Templates should provide different layouts while maintaining the platform's design consistency.

## 6.3 Editable Page Content

Organizations shall be able to:

- Edit page headings.
- Edit event descriptions.
- Add event highlights.
- Upload custom banners.
- Upload custom images.
- Customize page appearance.

## 6.4 Supported Sections

The builder shall support the following sections:

| Section             | Description                   |
| ------------------- | ----------------------------- |
| Hero                | Event title, banner and CTA   |
| About the Event     | Detailed event description    |
| Highlights          | Important event information   |
| Event Schedule      | Session timeline              |
| Speakers / Guests   | Speaker profiles              |
| Sponsors            | Sponsor information and logos |
| Venue Details       | Event location information    |
| FAQs                | Frequently asked questions    |
| Contact Information | Organizer contact details     |
| Registration CTA    | Registration action           |

## 6.5 Section Management

- FR-041: Organizations shall be able to add sections.
- FR-042: Organizations shall be able to edit sections.
- FR-043: Organizations shall be able to remove sections.
- FR-044: Organizations shall be able to reorder sections.
- FR-045: The initial mandatory reordering mechanism shall support up/down controls.
- FR-046: Drag-and-drop section reordering shall be supported as a bonus feature.
- FR-047: Organizations shall be able to hide and show sections.
- FR-048: Organizations shall be able to duplicate sections as an additional enhancement.

## 6.6 Visual Customization

Organizations shall be able to customize:

- Primary color.
- Secondary color.
- Font family.
- Heading typography.
- Background appearance.
- Image positioning.
- Section spacing.
- Content alignment.

## 6.7 Preview and Publishing Integration

- FR-049: Organizations shall be able to preview their landing page before publishing.
- FR-050: The preview shall reflect current page content and customization.
- FR-051: The public page shall use the saved landing page configuration.
- FR-052: The system shall provide responsive desktop, tablet and mobile previews.
- FR-053: Organizations shall be able to save landing page changes.

**Acceptance Criteria:**

A non-technical organizer must be able to create a complete event landing page, customize its content and appearance, reorder sections, preview the result, and publish it without writing code.

---

# MODULE 05 — Dynamic Registration Form Builder

**Priority:** CORE

## 7.1 Purpose

Organizations shall be able to configure the information they collect from participants.

Each event shall have its own registration form configuration.

## 7.2 Supported Field Types

The mandatory field types are:

1. Short Text.
2. Long Text.
3. Email.
4. Phone.
5. Number.
6. Dropdown.
7. Radio.
8. Checkbox.
9. Date.

Bonus:

10. File Upload.

## 7.3 Field Configuration

Each field shall support:

- Field Label.
- Placeholder.
- Help Text.
- Required / Optional.
- Default Value.
- Field Options, where applicable.
- Validation Configuration.

## 7.4 Field Management

- FR-054: Organizations shall be able to add new fields.
- FR-055: Organizations shall be able to remove existing fields.
- FR-056: Organizations shall be able to edit field properties.
- FR-057: Organizations shall be able to mark fields mandatory or optional.
- FR-058: Organizations shall be able to configure dropdown options.
- FR-059: Organizations shall be able to configure radio options.
- FR-060: Organizations shall be able to configure checkbox options.
- FR-061: Organizations shall be able to reorder fields.
- FR-062: Organizations shall be able to preview the registration form.
- FR-063: The system shall support all mandatory field types.
- FR-064: The system shall support file uploads as a bonus feature.

## 7.5 Validation

Mandatory validation:

- Required field validation.
- Email format validation.
- Phone format validation.

Bonus validation:

- Minimum text length.
- Maximum text length.
- Minimum number.
- Maximum number.
- Custom field validation rules.

## 7.6 Public Form Integration

- FR-065: The registration form shall automatically appear on the event's public landing page.
- FR-066: The public form shall render fields according to the saved configuration.
- FR-067: The system shall validate submissions on both client and server.
- FR-068: Submitted values shall be stored in the database.
- FR-069: The system shall preserve submitted field values and their relationship to the configured form.

**Acceptance Criteria:**

An organizer must be able to create a form containing different field types, configure mandatory and optional fields, define selectable options, preview the form, and collect valid participant submissions.

---

# MODULE 06 — Ticket Categories & Capacity Management

**Priority:** CORE

## 8.1 Purpose

The platform shall support multiple free ticket categories per event.

Tickets are used to control registration categories and available capacity.

No payment functionality is required.

## 8.2 Ticket Categories

Example categories:

- General Pass.
- Student Pass.
- VIP Pass.
- Early Registration Pass.

Each ticket category shall support:

- Ticket Name.
- Description.
- Quantity.
- Registration Start Date.
- Registration End Date.

## 8.3 Capacity Management

The system shall support:

- Individual ticket capacity.
- Maximum event registration limit.
- Registered quantity.
- Remaining quantity.
- Registration availability.

## 8.4 Functional Requirements

- FR-070: Organizations shall be able to create multiple ticket categories.
- FR-071: Organizations shall be able to edit ticket categories.
- FR-072: Organizations shall be able to remove ticket categories subject to existing registration constraints.
- FR-073: Organizations shall be able to configure ticket quantities.
- FR-074: Organizations shall be able to configure maximum event capacity.
- FR-075: Organizations shall be able to define registration start dates.
- FR-076: Organizations shall be able to define registration end dates.
- FR-077: The public page shall display remaining seats.
- FR-078: The system shall prevent registrations when a ticket category is sold out.
- FR-079: The system shall automatically stop registrations when event capacity is reached.
- FR-080: The system shall automatically stop registrations after the configured registration end date.
- FR-081: The system shall ensure ticket and event capacity limits cannot be exceeded.

## 8.5 Additional Capacity Rules

The implementation should ensure that simultaneous registration attempts cannot exceed available capacity.

Capacity allocation and registration creation should be handled reliably using appropriate database transactions or equivalent concurrency-safe mechanisms.

---

# MODULE 07 — Publishing & Public Event URLs

**Priority:** CORE

## 9.1 Public Event URLs

Every event shall have a unique, readable public URL.

Example:

`https://yourapp.com/event/techfest-2027`

## 9.2 Publishing Controls

Organizations shall be able to:

- Publish events.
- Unpublish events.
- Close registrations.
- Reopen registrations when permitted.

## 9.3 Functional Requirements

- FR-082: The system shall generate a unique event slug.
- FR-083: The system shall generate a public event URL.
- FR-084: Public visitors shall access published event pages without authentication.
- FR-085: The system shall display complete event information publicly.
- FR-086: Visitors shall be able to access the configured registration form.
- FR-087: Visitors shall be able to select an available ticket category.
- FR-088: Organizations shall be able to publish events.
- FR-089: Organizations shall be able to unpublish events.
- FR-090: Organizations shall be able to close registrations independently of event publication.
- FR-091: Unpublished events shall not be available through normal public event discovery.
- FR-092: The system shall handle invalid or unavailable event URLs appropriately.

---

# MODULE 08 — Participant Registration

**Priority:** CORE

## 10.1 Registration Workflow

The participant registration workflow shall be:

1. Visitor opens a public event page.
2. Visitor views event information.
3. Visitor selects a ticket category.
4. Visitor completes the registration form.
5. Visitor submits registration.
6. The system validates the submission.
7. The system creates the registration.
8. The system generates a unique registration ID.
9. The system displays a confirmation page.
10. The system sends a confirmation email.

## 10.2 Registration Data

The system shall store:

- Registration ID.
- Event ID.
- Ticket Category ID.
- Participant information.
- Dynamic form responses.
- Registration timestamp.
- Registration status.

All submitted custom field values must be retained.

## 10.3 Functional Requirements

- FR-093: Visitors shall be able to register for published events.
- FR-094: Visitors shall be able to select ticket categories.
- FR-095: The system shall validate the configured registration form.
- FR-096: The system shall validate ticket availability.
- FR-097: The system shall save submitted registration information.
- FR-098: The system shall generate a unique registration ID.
- FR-099: The system shall associate each registration with its event and ticket category.
- FR-100: The system shall display a confirmation page.
- FR-101: The system shall send registration confirmation emails.
- FR-102: The system shall prevent registrations for closed or unavailable events.
- FR-103: The system shall handle registration failures with clear messages.

## 10.4 Bonus — Digital Tickets

The system shall support downloadable participant tickets.

Ticket information:

- Event Logo.
- Event Name.
- Participant Name.
- Registration ID.
- Ticket Category.
- Event Date and Time.
- Venue.
- QR Code.

The QR code shall represent a verifiable registration reference.

---

# MODULE 09 — Event Management Dashboard

**Priority:** CORE

## 11.1 Event Statistics

Each event shall have a dedicated management dashboard.

Statistics:

- Total Registrations.
- Registrations per Ticket Category.
- Seats Remaining.
- Total Capacity.
- Registration Status.

## 11.2 Bonus Analytics

The system shall support:

- Registrations-over-time chart.
- Daily registration trends.
- Ticket category distribution.
- Capacity utilization.

## 11.3 Participant Management

Organizations shall be able to view all event participants.

The participant list shall include:

- Registration ID.
- Participant Name.
- Email.
- Phone.
- Ticket Category.
- Registration Date.

## 11.4 Search and Filtering

- FR-104: Organizations shall be able to view all participants for their events.
- FR-105: Organizations shall be able to view complete participant details.
- FR-106: Organizations shall be able to search participants by name.
- FR-107: Organizations shall be able to search participants by email.
- FR-108: Organizations shall be able to search participants by phone.
- FR-109: Organizations shall be able to filter by ticket category.
- FR-110: Organizations shall be able to filter by registration date.
- FR-111: Organizations shall be able to export participant information to CSV.
- FR-112: The system shall display event registration statistics.
- FR-113: The system shall display registrations per ticket category.
- FR-114: The system shall calculate remaining seats.
- FR-115: The system shall support registration-over-time charts as a bonus feature.

## 11.5 Event Actions

Organizations shall be able to:

- Edit event details.
- Edit landing pages.
- Edit registration forms.
- Edit ticket categories.
- Close registrations.
- Publish events.
- Unpublish events.
- Delete events.
- Cancel events.

All actions must respect ownership and registration integrity.

---

# MODULE 10 — Platform Admin Panel

**Priority:** BONUS

## 12.1 Purpose

The platform shall provide a separate administration experience for platform owners.

The administrator must have a dedicated login and administrative authorization.

## 12.2 Admin Dashboard

Display:

- Total Organizations.
- Active Organizations.
- Inactive Organizations.
- Total Events.
- Published Events.
- Total Registrations.

## 12.3 Organization Management

The administrator shall be able to:

- View all organizations.
- View organization details.
- View organization events.
- Activate organizations.
- Deactivate organizations.

## 12.4 Event Management

The administrator shall be able to:

- View all platform events.
- Review event details.
- Identify reported events.
- Take down inappropriate events.

## 12.5 Functional Requirements

- FR-116: The platform shall provide a separate admin login.
- FR-117: Administrators shall be able to view all organizations.
- FR-118: Administrators shall be able to view all events.
- FR-119: Administrators shall be able to view platform-wide registration totals.
- FR-120: Administrators shall be able to activate organizations.
- FR-121: Administrators shall be able to deactivate organizations.
- FR-122: Administrators shall be able to review reported events.
- FR-123: Administrators shall be able to take down inappropriate events.
- FR-124: Administrative operations shall require appropriate authorization.

## 12.6 Additional Admin Capabilities

- Platform activity dashboard.
- Organization growth analytics.
- Event creation trends.
- Registration trends.
- Administrative audit logs.
- Moderation history.

---

# MODULE 11 — UI/UX REQUIREMENTS

**Priority:** MANDATORY — APPLIES TO EVERY SCREEN

## 13.1 Design Quality

The application shall provide:

- Modern interface.
- Professional visual design.
- Consistent components.
- Clear navigation.
- Intuitive workflows.
- Responsive layouts.
- Accessible interactions.
- Consistent typography and spacing.

## 13.2 Responsive Design

The application shall support:

- Desktop.
- Tablet.
- Mobile.

Every important user journey must remain usable on mobile devices.

## 13.3 Validation and Feedback

- FR-125: Forms shall provide client-side validation.
- FR-126: APIs shall enforce server-side validation.
- FR-127: The system shall provide loading states.
- FR-128: The system shall provide meaningful empty states.
- FR-129: The system shall display clear error messages.
- FR-130: The system shall provide appropriate success feedback.
- FR-131: Navigation shall remain consistent throughout the application.
- FR-132: Event creation shall use an understandable step-by-step workflow.

---

# 4. ADDITIONAL PRODUCT ENHANCEMENTS

The following features extend the original hiring assignment.

They are part of the proposed GATHER product scope, but are not mandatory assignment requirements.

## 14.1 Advanced Landing Page Experience

- Multiple professionally designed templates.
- Drag-and-drop section reordering.
- Duplicate sections.
- Full-screen preview.
- Desktop, tablet, and mobile preview.
- SEO-friendly event pages.
- Social sharing metadata.
- Custom event branding.
- Sticky registration CTA.
- Section visibility controls.

## 14.2 Advanced Form Builder

- Field duplication.
- Field reordering.
- Conditional field visibility.
- Custom validation configuration.
- Form preview.
- Improved mobile form experience.
- File upload field.
- Form submission success and failure states.

Conditional field visibility is an additional enhancement, not an original assignment requirement.

## 14.3 QR Check-in System

The system shall support event-day attendee verification.

Capabilities:

- QR scanning interface.
- Manual registration ID search.
- Registration verification.
- Successful check-in.
- Duplicate check-in detection.
- Invalid QR handling.
- Attendee check-in list.
- Check-in statistics.

## 14.4 Waitlist Management

When ticket capacity is exhausted, the platform may allow visitors to join a waitlist.

Capabilities:

- Join waitlist.
- Store waitlist position.
- View waitlisted participants.
- Manage waitlist entries.
- Notify eligible participants when capacity becomes available.

Waitlist promotion rules must be defined during implementation.

## 14.5 Registration Cancellation

Capabilities:

- Participant cancellation.
- Cancellation confirmation.
- Registration status update.
- Capacity restoration where applicable.
- Organizer cancellation management.

## 14.6 Organization Team Management

Capabilities:

- Invite team members.
- Assign roles.
- Manage permissions.
- Remove team members.
- View team activity.

## 14.7 Notification Center

The system may provide notifications for:

- New registrations.
- Event publication.
- Registration deadlines.
- Capacity alerts.
- Team invitations.
- Event updates.

## 14.8 Automated Email Communication

The system may support:

- Registration confirmation.
- Event reminders.
- Event updates.
- Event cancellation notifications.
- Team invitations.
- Waitlist notifications.

## 14.9 Activity and Audit Logs

Track important operations, including:

- Organization registration.
- Event creation.
- Event updates.
- Landing page modifications.
- Form modifications.
- Ticket capacity changes.
- Publishing actions.
- Participant check-ins.
- Administrative moderation.

## 14.10 Event Discovery

A public event discovery experience may provide:

- Event search.
- Category filters.
- Location filters.
- Upcoming events.
- Featured events.
- Event detail navigation.

---

# 5. BUSINESS RULES

The following rules govern application behavior.

## 15.1 Organization Rules

1. Every organization must have a unique account.
2. Organization email addresses must be unique.
3. Organizations must only manage their own resources.
4. Organization authorization must be checked on the server.
5. Deactivated organizations must not perform restricted organization operations.

## 15.2 Event Rules

1. Every event must belong to an organization.
2. Every event must have a unique public slug.
3. Only published events shall be publicly accessible through their event pages.
4. Organizations may edit their own events.
5. Cancelled events must not accept new registrations.
6. Unpublishing an event must not silently delete its existing registrations.

## 15.3 Registration Rules

1. Registration must only be accepted for eligible events.
2. Registration must only be accepted during the configured registration window.
3. Registration must require a valid ticket category.
4. Registration must respect ticket capacity.
5. Registration must respect event capacity.
6. Required form fields must be completed.
7. Submitted form responses must be associated with the correct event.
8. Every successful registration must receive a unique registration ID.
9. Registration creation must not result in exceeding ticket capacity.

## 15.4 Ticket Rules

1. All ticket categories are free.
2. Every ticket category must belong to an event.
3. Ticket capacity must be a valid non-negative quantity.
4. Registered quantity must never exceed ticket capacity.
5. Remaining capacity must be calculated correctly.
6. Sold-out categories must not accept new registrations.
7. Registration windows must be enforced on the server.

## 15.5 Landing Page Rules

1. Every event may have its own landing page configuration.
2. Only supported sections can be rendered.
3. Organizations may customize their own event pages.
4. Published pages must use saved configurations.
5. Public visitors must not access editing functionality.
6. Invalid or missing sections must be handled safely.

## 15.6 Participant Rules

1. Participants must be associated with the correct event.
2. Every registration must reference a valid ticket category.
3. Participant information must be stored securely.
4. Participant data must not be accessible to unrelated organizations.
5. QR tickets must reference valid registrations.

## 15.7 Administrative Rules

1. Admin operations require administrator privileges.
2. Organization owners cannot access platform administration.
3. Administrative actions must be authorized server-side.
4. Organization deactivation must prevent unauthorized access.
5. Event moderation must preserve an appropriate administrative record.

---

# 6. NON-FUNCTIONAL REQUIREMENTS

## 16.1 Security

The system shall:

- Hash passwords using a secure password hashing algorithm.
- Use secure authentication and session management.
- Enforce server-side authorization.
- Prevent cross-organization data access.
- Validate all API inputs.
- Protect against common web application vulnerabilities.
- Protect sensitive environment variables.
- Prevent secrets from being committed to source control.
- Apply appropriate upload restrictions.
- Protect administrative routes.
- Apply rate limiting to sensitive endpoints.
- Avoid exposing unnecessary personal information.

## 16.2 Performance

The system should:

- Load dashboard information efficiently.
- Paginate large participant datasets.
- Optimize uploaded images.
- Avoid unnecessary API requests.
- Use appropriate database indexes.
- Load analytics efficiently.
- Support asynchronous operations where appropriate.

## 16.3 Reliability

The system shall:

- Handle API failures gracefully.
- Prevent inconsistent registration records.
- Maintain ticket capacity integrity.
- Handle concurrent registration requests safely.
- Avoid duplicate processing of the same registration submission.
- Provide clear error responses.
- Preserve data integrity during updates.

## 16.4 Scalability

The architecture should support:

- Multiple organizations.
- Multiple events per organization.
- Multiple participants per event.
- Dynamic registration form configurations.
- Growing event datasets.
- Platform-wide analytics.
- Future feature extensions.

## 16.5 Maintainability

The implementation should provide:

- Modular application architecture.
- Reusable components.
- Consistent naming conventions.
- Clear separation of concerns.
- Centralized validation.
- Consistent API response structures.
- Database migrations.
- Meaningful Git commits.
- Technical documentation.

## 16.6 Accessibility

The application should follow accessibility best practices:

- Keyboard-accessible controls.
- Appropriate labels.
- Visible focus states.
- Sufficient text contrast.
- Meaningful error descriptions.
- Semantic page structure.
- Accessible form interactions.

---

# 7. DATA REQUIREMENTS

The database design must support the following primary entities.

| Entity                      | Purpose                                        |
| --------------------------- | ---------------------------------------------- |
| Organizations               | Organization profiles and ownership            |
| Users                       | Authenticated users                            |
| Organization Members        | Organization team membership and roles         |
| Events                      | Event details and configuration                |
| Event Media                 | Banners, logos and additional images           |
| Landing Page Configurations | Page structure and customization               |
| Landing Page Sections       | Editable section content and ordering          |
| Registration Forms          | Event-specific form definitions                |
| Registration Fields         | Dynamic form field configuration               |
| Registration Field Options  | Dropdown, radio and checkbox options           |
| Ticket Categories           | Free ticket definitions and capacity           |
| Registrations               | Participant registration records               |
| Registration Responses      | Dynamic submitted form values                  |
| Digital Tickets             | Ticket and QR reference information            |
| Check-in Records            | Attendee check-in history                      |
| Waitlist Entries            | Optional waitlist records                      |
| Notifications               | User and organization notifications            |
| Reports                     | Reported events and moderation requests        |
| Activity Logs               | Important platform and organization operations |

## 17.1 Data Integrity

- Every event must reference an organization.
- Every landing page configuration must reference an event.
- Every registration form must reference an event.
- Every ticket category must reference an event.
- Every registration must reference an event.
- Every registration must reference a valid ticket category.
- Registration responses must reference their corresponding registration and form fields.
- Administrative and organization-level relationships must be enforced.
- Deletion behavior must preserve necessary registration and audit history.

The exact database relationships, indexes, constraints, and deletion policies shall be defined in the database architecture documentation.

---

# 8. USER EXPERIENCE REQUIREMENTS

## 18.1 Public Website

The public website shall include:

- Homepage.
- Features.
- How It Works.
- Event Discovery.
- About.
- Contact.
- Organization Login.
- Organization Registration.

## 18.2 Organization Application

The authenticated application shall include:

- Dashboard.
- Events.
- Event Creation.
- Event Overview.
- Landing Page Builder.
- Registration Form Builder.
- Ticket Management.
- Participant Management.
- Analytics.
- QR Check-in.
- Notifications.
- Team Management.
- Organization Settings.

## 18.3 Platform Administration

The administration interface shall include:

- Admin Login.
- Admin Dashboard.
- Organization Management.
- Event Management.
- Reported Events.
- Platform Analytics.
- Activity Logs.
- Admin Settings.

## 18.4 Interaction States

Every major component must account for:

- Default.
- Hover.
- Focus.
- Active.
- Disabled.
- Loading.
- Error.
- Success.
- Empty.

---

# 9. ACCEPTANCE CRITERIA

The project shall be considered functionally complete when the following user journeys work successfully.

## AC-01 — Organization Onboarding

- An organization can register.
- The system validates its information.
- The organization can verify its email.
- The organization can log in.
- The organization can access its dashboard.
- The organization can log out.

## AC-02 — Organization Isolation

- Organization A can view its events.
- Organization B can view its events.
- Organization A cannot access Organization B's protected resources.
- Unauthorized API requests are rejected.

## AC-03 — Event Creation

- An organization can create an event.
- The system validates event information.
- The organization can upload event media.
- The event can be saved.
- The organization can edit the event.

## AC-04 — Landing Page Creation

- An organization can select a template.
- The organization can edit page content.
- The organization can add sections.
- The organization can remove sections.
- The organization can reorder sections.
- The organization can customize appearance.
- The organization can preview the page.
- The saved configuration renders correctly.

## AC-05 — Dynamic Registration Form

- An organization can add registration fields.
- All mandatory field types are supported.
- The organization can configure field options.
- The organization can configure required and optional fields.
- The organization can preview the form.
- The public form renders the saved configuration.
- Invalid submissions are rejected.

## AC-06 — Ticket Management

- An organization can create multiple ticket categories.
- Ticket capacity can be configured.
- Registration windows can be configured.
- Remaining capacity is displayed.
- Sold-out categories reject registrations.
- Event capacity cannot be exceeded.

## AC-07 — Publishing

- An event receives a unique public URL.
- Published events are publicly accessible.
- Unpublished events are not normally publicly accessible.
- Organizations can close registrations.
- Registration availability is correctly enforced.

## AC-08 — Participant Registration

- A visitor can open a published event.
- A visitor can select a ticket.
- A visitor can complete the dynamic registration form.
- The system validates the submission.
- A unique registration ID is generated.
- Registration information is saved.
- A confirmation page is displayed.
- A confirmation email is sent.

## AC-09 — Event Management

- Organizations can view registrations.
- Organizations can search participants.
- Organizations can filter participants.
- Organizations can view participant details.
- Organizations can export participant information.
- Event statistics display correct information.

## AC-10 — Digital Tickets and Check-in

- A participant can access a downloadable ticket.
- The ticket contains a valid QR code.
- Authorized event staff can verify the QR code.
- Duplicate check-in attempts are handled correctly.

## AC-11 — Platform Administration

- An administrator can log in separately.
- An administrator can view organizations.
- An administrator can view events.
- An administrator can view platform-wide registration statistics.
- An administrator can activate and deactivate organizations.
- An administrator can moderate inappropriate events.

## AC-12 — Overall Quality

- The application works on desktop, tablet and mobile.
- Forms provide appropriate validation.
- Loading states are available.
- Empty states are available.
- Error messages are understandable.
- Core workflows work end to end.
- No organization can access another organization's private data.

---

# 10. ASSUMPTIONS AND CONSTRAINTS

The following assumptions are established for the initial requirements baseline.

1. All event registrations are free.
2. No payment gateway is required.
3. Organizations manage their own events.
4. Public visitors do not need an account to register.
5. Event pages are publicly accessible only when published.
6. Every event has a unique public URL.
7. Every event can have its own registration form configuration.
8. Every event can have multiple free ticket categories.
9. Email confirmation is required after successful registration.
10. QR-based downloadable tickets are a bonus feature.
11. The admin panel is a bonus feature but is included in the planned product scope.
12. The application must be responsive.
13. File storage may use a supported external storage provider.
14. The application must support server-side validation and authorization.
15. The project shall be developed individually, and all submitted code must be understood by the developer.

## 10.1 Decisions Requiring Implementation Definition

The following details are not fully specified by the original assignment and must be defined during implementation:

- Exact authentication and session strategy.
- Exact organization team role definitions.
- Duplicate participant registration policy.
- Participant cancellation policy.
- Event deletion and archival policy.
- Waitlist promotion policy.
- QR ticket verification strategy.
- Registration response retention policy.
- File upload size and format restrictions.
- Email retry and delivery failure handling.
- Event timezone handling.
- Registration concurrency strategy.
- Public event SEO configuration.

These decisions must be documented rather than silently assumed.

---

# 11. OUT OF SCOPE

The following capabilities are not part of the original assignment's mandatory scope:

- Paid ticket sales.
- Payment gateway integration.
- Ticket refunds.
- Commission management.
- Revenue settlement.
- Complex financial reporting.

Such capabilities may be considered in future product versions.

---

# 12. REQUIREMENT PRIORITY AND TRACEABILITY

The original assignment's evaluation priorities are:

| Evaluation Area                  | Weight |
| -------------------------------- | -----: |
| Core Functionality — Modules 1–9 |     40 |
| Landing Page & Form Builder      |     20 |
| Security & Data Handling         |     10 |
| Code Quality                     |     10 |
| Database Design                  |     10 |
| UI/UX                            |      5 |
| Documentation & Git              |      5 |
| Bonus Features                   |    +10 |

The implementation must prioritize complete, reliable user journeys over partially implemented features.

## 12.1 Priority Definitions

**P0 — Mandatory Core**

Required to satisfy the original assignment.

**P1 — Assignment Bonus**

Optional in the original assignment but included in the planned project scope.

**P2 — Product Enhancement**

Additional functionality designed to differentiate GATHER from a basic event management assignment.

## 12.2 Feature Classification

| Feature                              | Priority |
| ------------------------------------ | -------- |
| Organization authentication          | P0       |
| Organization dashboard               | P0       |
| Event creation                       | P0       |
| Landing page builder                 | P0       |
| Dynamic form builder                 | P0       |
| Ticket categories and capacity       | P0       |
| Publishing and public URLs           | P0       |
| Participant registration             | P0       |
| Event management dashboard           | P0       |
| Multiple landing page templates      | P1       |
| Drag-and-drop section reordering     | P1       |
| Multiple event images                | P1       |
| Promotional video links              | P1       |
| File upload form fields              | P1       |
| Advanced custom validation           | P1       |
| Downloadable QR tickets              | P1       |
| Registration analytics charts        | P1       |
| Platform admin panel                 | P1       |
| Organization activation/deactivation | P1       |
| Event moderation                     | P1       |
| QR check-in                          | P2       |
| Waitlist management                  | P2       |
| Registration cancellation            | P2       |
| Team management                      | P2       |
| Notification center                  | P2       |
| Activity and audit logs              | P2       |
| Event discovery                      | P2       |
| Advanced SEO and social sharing      | P2       |
| Conditional form fields              | P2       |

---

# 13. FINAL REQUIREMENTS STATEMENT

GATHER shall be developed as a complete, modular, secure, responsive, and scalable Event Management and Registration SaaS platform.

The initial release must cover all nine Core Modules from the Addon Shareware hiring assignment.

The planned full product scope additionally includes all relevant Bonus features, including the platform administration panel, advanced landing page templates, drag-and-drop editing, advanced form fields, custom validation, downloadable QR tickets, and registration analytics.

Additional product enhancements shall be implemented after the core and bonus functionality is stable.

The most important quality requirements are:

1. All core modules must work end to end.
2. Landing page and registration form builders must be flexible and intuitive.
3. Organization-level data isolation must be enforced server-side.
4. Ticket capacity and registration data must remain consistent.
5. Public event pages must render correctly.
6. Participant registration must be reliable.
7. The administrative experience must be properly isolated and authorized.
8. The codebase must remain maintainable and understandable.
9. The interface must be professional and responsive.
10. All implementation decisions and assumptions must be documented.

**The objective is not simply to complete a hiring assignment. It is to deliver a fully functional event management product that can be demonstrated, maintained, extended, and eventually used by real organizations.**

---

**Document End**

Document: `REQUIREMENTS.md`  
Project: GATHER  
Version: 1.0.0

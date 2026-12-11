# GATHER Documentation

This directory contains the product requirements, technical architecture, design system, and design references for **GATHER**.

## Core Documentation

- [REQUIREMENTS.md](./REQUIREMENTS.md) — Functional and non-functional product requirements.
- [IMPLEMENTATION.md](./IMPLEMENTATION.md) — Technical architecture, database schema, API boundaries, and implementation plan.
- [DESIGN.md](./DESIGN.md) — GATHER design system tokens, typography, color rules, and component guidelines (from Stitch export `gather_design_system.md`).
- [CHANGELOG.md](./CHANGELOG.md) — Project changelog and versioning guidelines.

## Design References

Screen-wise HTML prototypes and supporting design-system references exported from Stitch live under `docs/design-references/`. These files are **static design references only** and must not be treated as production application code inside `apps/web/`.

| Screen / Reference              | Path                                                                                           | Description                                                                |
| ------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Public Homepage                 | [public_homepage/code.html](./design-references/public_homepage/code.html)                     | Editorial marketing homepage and hero layout                               |
| Organization Dashboard          | [organization_dashboard/code.html](./design-references/organization_dashboard/code.html)       | Authenticated organization overview and event management dashboard         |
| Landing Page Builder            | [landing_page_builder/code.html](./design-references/landing_page_builder/code.html)           | No-code event landing page builder interface                               |
| Registration Form Builder       | [registration_form_builder/code.html](./design-references/registration_form_builder/code.html) | Dynamic event registration form builder interface                          |
| Public Event Landing Page       | [public_event_landing_page/code.html](./design-references/public_event_landing_page/code.html) | Published public event page and registration entry point                   |
| GATHER Design System (Original) | [gather_design_system.md](./design-references/gather_design_system.md)                         | Original Stitch design system markdown (mirrored at `docs/DESIGN.md`)      |
| Steep Style Reference           | [steep_style_reference.md](./design-references/steep_style_reference.md)                       | Previous `docs/DESIGN.md` baseline style reference preserved for reference |

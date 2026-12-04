# ResourceHub - Shared Resources Booking System

ResourceHub is the first microproject in a learning portfolio of 10 projects. All 10 projects share **one GitHub monorepo**; no repository will be created per project or per frontend/backend.

ResourceHub uses Flutter, NestJS and PostgreSQL for a single organization/instance (no multitenancy).

## Product scope

- Public registration; every new account is assigned USER by default.
- No role selector or role-management UI. ADMIN promotion is a controlled manual database operation.
- All profile fields are required: first names, surnames, address, phone, email and department. Role is assigned by the system.
- Users can view/edit their own personal profile.
- Department and resource-category catalogs are manually loaded; the app selects existing values.
- Resource category maps to a predefined SVG.
- Resources have ACTIVE, INACTIVE and DELETED lifecycle states.
- Admin profile lists all ACTIVE and INACTIVE resources, never DELETED ones.
- Delete in the resource form is a soft delete; history remains intact.
- Reservations: Monday-Friday, 08:00–17:00 in America/Mexico_City; start at least one hour ahead and within the next 15 days.
- Minimum reservation duration is 30 minutes. Start and end can be chosen freely with minute precision; there are no fixed 30-minute increments.
- A reservation must begin and end on the same day and finish no later than 17:00. Multi-day use requires one reservation per day.
- Only the reservation creator may cancel, at least 15 minutes before start.
- Overlapping concurrent reservations cannot both succeed.
- Authentication policy: 10-minute access JWT, refresh rotation, 30-minute idle timeout and 8-hour absolute session lifetime.

## Technology baseline

- Flutter / Dart
- NestJS / TypeScript
- PostgreSQL 19.0
- REST API

## Monorepo structure

```text
apps/
  mobile/       # ResourceHub Flutter app
  api/          # ResourceHub NestJS API
docs/
  analysis/
  design/
  decisions/
  operations/
  reference/    # Markdown project reference pages; no GitHub Wiki
.github/
  ISSUE_TEMPLATE/
```

Future microprojects will live in separate folders within this same monorepo.

## Project tracking

- [GitHub Issues](https://github.com/manypark/shared-resources-booking-system/issues)
- [Backlog index](docs/github-backlog-index.md)
- [GitHub Projects setup](docs/github-project-setup.md)

## Core documentation

- [Functional analysis](docs/analysis/problem-analysis.md)
- [Open product decisions](docs/analysis/open-decisions.md)
- [Screen specification](docs/design/ui-screens.md)
- [ADR template](docs/decisions/ADR-template.md)
- [ADR-001: Session management](docs/decisions/ADR-001-session-management.md)
- [ADR-002: Resource soft delete](docs/decisions/ADR-002-resource-soft-delete.md)
- [ADR-003: Reservation time windows](docs/decisions/ADR-003-reservation-time-windows.md)
- [Admin provisioning procedure](docs/operations/admin-provisioning.md)
- [Reference documentation index](docs/reference/Home.md)

No GitHub Wiki will be used. All documentation is version-controlled under `docs/`.

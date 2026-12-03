# ResourceHub - Shared Resources Booking System

ResourceHub is a learning project built as a **single monorepo** with a Flutter mobile client, a NestJS API and one PostgreSQL database. It helps members of one organization discover shared resources and reserve time slots while preventing overlapping reservations.

## Current product scope

- Public account registration, sign-in and token refresh.
- USER and ADMIN roles, with role changes controlled by an administrator.
- Personal profile view/edit for all users.
- Controlled department and resource-category catalogs.
- Resource catalog, SVG icon per category, active/inactive state.
- Resource detail and availability constrained to weekdays 08:00–17:00.
- Reservations made at least one hour in advance and up to 15 days ahead.
- Immediate confirmation and concurrency-safe conflict handling.
- User-owned reservation history; only the creator can cancel, at least 15 minutes before start.
- Admin resource create/edit/deactivate/delete.
- Historical reservations remain readable after a resource is deleted.

## Technology baseline

- Flutter / Dart
- NestJS / TypeScript
- PostgreSQL 19.0 (latest major stable release as of 2026-12-03)
- REST API

## Repository layout

```text
apps/
  mobile/       # Flutter app
  api/          # NestJS API
docs/
  analysis/     # Product analysis and requirements
  design/       # UI screen specification
  decisions/    # Architecture Decision Records
  wiki-seed/    # Markdown reference pages retained as project documentation
.github/
  ISSUE_TEMPLATE/
```

All documentation is maintained as version-controlled files under `docs/`. **We will not use or publish a GitHub Wiki.**

## Project tracking

- [GitHub Issues](https://github.com/manypark/shared-resources-booking-system/issues)
- [Backlog index](docs/github-backlog-index.md)
- [GitHub Projects setup guide](docs/github-project-setup.md)

GitHub Projects v2 and native sub-issue relationships must be configured through the GitHub UI; task/story references are maintained in Issues and the backlog index.

## Documentation

- [Functional analysis](docs/analysis/problem-analysis.md)
- [Screen specification](docs/design/ui-screens.md)
- [ADR template](docs/decisions/ADR-template.md)
- [Backlog index](docs/github-backlog-index.md)

## Working agreement

1. No pattern or architecture is adopted only for practice; every decision must solve a concrete problem.
2. Business rules are enforced by the backend, not trusted to the Flutter client.
3. Critical domain rules receive automated tests, including concurrency tests.
4. Material architecture and technology decisions are documented as ADRs.
5. Changes are delivered through Pull Requests and reviewed against acceptance criteria.

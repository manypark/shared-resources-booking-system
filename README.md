# ResourceHub - Shared Resources Booking System

ResourceHub is a learning project built with Flutter (mobile client) and NestJS (API). It helps members of one organization discover shared resources and reserve time slots while preventing overlapping reservations.

## MVP scope

- One organization, with `USER` and `ADMIN` roles.
- Authentication and role-based access.
- Active resource catalog, search and category filtering.
- Resource detail and date-based availability.
- Immediate reservation confirmation.
- User's upcoming reservations and history.
- Cancellation of a user's future reservation.
- Admin management of resources.
- Server-side protection against overlapping concurrent reservations.

Out of scope for the first MVP: multi-tenancy, recurring bookings, approval workflows, payments, push/email/SMS notifications, and external calendar integrations.

## Repository layout

```text
apps/
  mobile/       # Flutter app (to be scaffolded after analysis)
  api/          # NestJS API (to be scaffolded after analysis)
docs/
  analysis/     # Product and requirements analysis
  decisions/    # Architecture Decision Records
  wiki-seed/   # Markdown pages prepared for the GitHub Wiki
.github/
  ISSUE_TEMPLATE/
```

## Project tracking

Repository: [GitHub Issues](https://github.com/manypark/shared-resources-booking-system/issues)

The initial backlog uses one Epic, seven User Stories and technical Task issues. Each Task references its parent User Story in the issue body. The connector used for this setup does not expose GitHub Projects v2 creation or native sub-issue linking; create the Project board and attach these issues through the GitHub UI.

## Documentation

- [Day 1 - Problem analysis](docs/analysis/problem-analysis.md)
- [Wiki seed pages](docs/wiki-seed/Home.md)
- [ADR template](docs/decisions/ADR-template.md)

## Working agreement

1. No pattern or architecture is adopted only for practice; each decision must solve a concrete problem.
2. Business rules are enforced by the backend, not trusted to the Flutter client.
3. Critical domain rules receive automated tests.
4. Every meaningful architectural/technology decision is documented as an ADR.
5. Changes are delivered through Pull Requests and reviewed against acceptance criteria.

## Current status

Day 1 - Problem analysis. No production code is intended to be added until the MVP scope and open business rules are reviewed.

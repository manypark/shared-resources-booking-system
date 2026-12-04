# Architecture Overview

## Chosen architecture baseline

ResourceHub will use Domain-Driven Design (DDD) with Clean Architecture in both the Flutter frontend and NestJS backend.

- Backend: NestJS / TypeScript, DDD + Clean Architecture.
- Frontend: Flutter / Dart, DDD + Clean Architecture.
- Frontend presentation pattern: MVVM.
- Frontend layers: Presentation, Domain, Infrastructure. The intermediate/outer implementation layer is named Infrastructure, not Data.
- Hexagonal Architecture is intentionally not adopted in ResourceHub; it is reserved for a later portfolio project.
- The application remains a modular monolith in one repository and one deployment; the Bounded Contexts are logical module boundaries, not microservices.

The strategic DDD baseline is documented in [Domain Map and Bounded Contexts](../architecture/domain-map.md). The three approved contexts are Identity & Access, Resource Management and Reservations. Reservations is the Core Domain.

## Established constraints

- One monorepo for the 10-project portfolio.
- ResourceHub uses Flutter/Dart, NestJS/TypeScript and PostgreSQL 19.0.
- No multitenancy.
- The backend and persistence enforce business rules; Flutter provides user feedback and early validation but is not authoritative.
- Reservation overlap must be prevented under concurrent requests.
- Resource deletion is soft delete; reservation history retains a booking-time snapshot.
- Public registrations receive USER. ADMIN promotion is a controlled manual database operation.
- Access JWT is 10 minutes; session idle timeout is 30 minutes; absolute timeout is 8 hours; refresh token rotates.

## Architecture design still to complete

- Tactical DDD model: entities, Value Objects, Aggregates, Aggregate Roots, invariants and Domain Services.
- Backend Clean Architecture layer responsibilities and module boundaries.
- Frontend Clean Architecture layer responsibilities and MVVM collaboration.
- Design-pattern selection and justification for backend and frontend.
- Final folder trees for `apps/api` and `apps/mobile`.

Do not add patterns or architectural mechanisms merely to include them. Every choice must address a real domain rule, dependency or testing need, and material decisions will be recorded in `docs/decisions/`.

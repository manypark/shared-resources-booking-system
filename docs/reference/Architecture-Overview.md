# Architecture Overview

## Approved architecture baseline

ResourceHub uses Domain-Driven Design (DDD) with Clean Architecture in both applications.

- Backend: NestJS / TypeScript, DDD + Clean Architecture.
- Frontend: Flutter / Dart, DDD + Clean Architecture and MVVM.
- Flutter layers: Presentation, Domain and Infrastructure (not Data).
- Backend is a modular monolith with three logical Bounded Contexts: Identity & Access, Resource Management and Reservations.
- The API is one deployable backend; the Flutter application is packaged/deployed separately.
- This repository is dedicated to ResourceHub. Each independent learning project will have its own repository; the portfolio is not committed to a fixed count of ten projects.
- Hexagonal Architecture is intentionally not adopted in ResourceHub; it is reserved for a later project.
- Bounded Contexts are module boundaries, not microservices.

The consolidated design, including Aggregates, Value Objects, policies, contracts, patterns and proposed folder trees, is documented in [Domain, Contracts and Architecture](../architecture/domain-and-architecture.md). The strategic map is in [Domain Map and Bounded Contexts](../architecture/domain-map.md).

## Established constraints

- No multitenancy.
- Backend and persistence enforce business rules; Flutter offers early validation and user feedback but is not authoritative.
- Reservation overlap must be prevented under concurrent requests.
- Resource deletion is soft delete; reservation history retains a booking-time snapshot.
- Public registrations receive USER. ADMIN promotion is a controlled manual database operation.
- Access JWT is 10 minutes; session idle timeout is 30 minutes; absolute timeout is 8 hours; refresh token rotates.
- Repository documentation is stored as Markdown under docs/; no GitHub Wiki is used.

## Day 2 architecture outputs

- [x] Three Bounded Contexts and Context Map.
- [x] Ubiquitous language and tactical DDD baseline.
- [x] Aggregates, Aggregate Roots, Value Objects and invariants.
- [x] Reservation policies, cancellation, availability and concurrency rules.
- [x] Cross-context and Repository contracts.
- [x] Backend Clean Architecture layers and module boundaries.
- [x] Flutter Clean Architecture layers and MVVM.
- [x] Pattern selection and justification.
- [x] Proposed folder trees for apps/api and apps/mobile.

Implementation, database schema, migrations and automated tests are subsequent development work.

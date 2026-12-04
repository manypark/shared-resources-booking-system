# Architecture Overview

The architecture will be completed during the architecture-design stage.

## Established constraints
- One monorepo for the 10-project portfolio.
- ResourceHub uses Flutter/Dart, NestJS/TypeScript and PostgreSQL 19.0.
- No multitenancy.
- Backend and persistence enforce business rules, not only Flutter.
- Reservation overlap must be prevented under concurrent requests.
- Resource deletion is soft delete; reservation history retains a booking-time snapshot.
- Public registrations receive USER. ADMIN promotion is a controlled manual database operation.
- Access JWT is 10 minutes; session idle timeout is 30 minutes; absolute timeout is 8 hours; refresh token rotates.

Do not choose Clean Architecture, Hexagonal Architecture, DDD, CQRS or design patterns just to include them. Design boundaries around actual domain rules and dependencies; record material decisions as ADRs in `docs/decisions/`.

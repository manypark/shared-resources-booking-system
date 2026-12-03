# Architecture Overview

This page will be completed during the architecture-design stage, after product decisions are closed.

## Constraints already established
- One monorepo for the portfolio; no separate repository for frontend and backend or for each microproject.
- ResourceHub uses Flutter/Dart, NestJS/TypeScript and PostgreSQL 19.0.
- Business rules are enforced by the API and persistence layer, not only in Flutter.
- Domain code should not depend on the Flutter framework, NestJS transport classes or ORM models.
- Reservation overlap must be prevented under concurrent requests.
- Reservation history must survive resource deletion through an immutable snapshot.

## Architecture decisions
Do not declare Clean Architecture, Hexagonal Architecture, DDD, CQRS or a design pattern as selected until its boundaries and consequences have been analyzed. Record each material choice as an ADR in `docs/decisions/`.

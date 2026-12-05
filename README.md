# ResourceHub - Shared Resources Booking System

ResourceHub es una aplicación para administrar y reservar recursos compartidos dentro de una organización. Este repositorio está dedicado exclusivamente a ResourceHub.

**Política del portafolio:** cada proyecto de aprendizaje tendrá su propio repositorio independiente. El portafolio podrá crecer según los objetivos; no existe el compromiso de desarrollar diez proyectos ni de alojarlos todos en este repositorio.

ResourceHub utiliza Flutter, NestJS y PostgreSQL para una organización/instancia (sin multitenancy).

## Product scope

- Registro público; cada cuenta nueva recibe USER por defecto.
- No hay selector ni gestión de roles dentro de la app. La promoción a ADMIN es un procedimiento manual controlado en base de datos.
- Todos los campos del perfil son obligatorios: nombres, apellidos, domicilio, teléfono, correo y departamento. El rol lo asigna el sistema.
- Cada usuario consulta y edita su propio perfil.
- Los catálogos de departamentos y categorías de recursos se cargan manualmente.
- Cada categoría de recurso se asocia a un SVG predefinido.
- Estados de recurso: ACTIVE, INACTIVE y DELETED.
- La eliminación de recursos es lógica (soft delete); se conserva el historial.
- Reservas: lunes a viernes, 08:00–17:00 en America/Mexico_City; inicio al menos una hora adelante y dentro de los próximos 15 días.
- Duración mínima de 30 minutos; selección libre con precisión de minutos, sin incrementos fijos.
- Cada reserva empieza y termina el mismo día y no finaliza después de las 17:00.
- Solo el creador puede cancelar, con al menos 15 minutos antes del inicio.
- Reservas solapadas concurrentes no pueden confirmarse ambas.
- Sesión: access JWT de 10 minutos, inactividad de 30 minutos, duración absoluta de 8 horas y refresh token rotativo.

## Technology

- Flutter / Dart
- NestJS / TypeScript
- PostgreSQL
- REST API

## Repository structure

    apps/
      mobile/       # Flutter app
      api/          # NestJS API
    docs/
      analysis/
      architecture/
      design/
      decisions/
      operations/
      reference/
    .github/
      ISSUE_TEMPLATE/

El backend es un monolito modular con tres Bounded Contexts. Flutter y la API son aplicaciones separadas dentro de este mismo repositorio.

## Project tracking

- [GitHub Issues](https://github.com/manypark/shared-resources-booking-system/issues)
- [Backlog index](docs/github-backlog-index.md)
- [GitHub Projects setup](docs/github-project-setup.md)

## Core documentation

- [Functional analysis](docs/analysis/problem-analysis.md)
- [Domain, contracts and architecture baseline](docs/architecture/domain-and-architecture.md)
- [Domain map and Bounded Contexts](docs/architecture/domain-map.md)
- [Open product decisions](docs/analysis/open-decisions.md)
- [Screen specification](docs/design/ui-screens.md)
- [ADR-001: Session management](docs/decisions/ADR-001-session-management.md)
- [ADR-002: Resource soft delete](docs/decisions/ADR-002-resource-soft-delete.md)
- [ADR-003: Reservation time windows](docs/decisions/ADR-003-reservation-time-windows.md)
- [Admin provisioning procedure](docs/operations/admin-provisioning.md)
- [Reference documentation index](docs/reference/Home.md)

All documentation is version-controlled under docs/; no GitHub Wiki is used.

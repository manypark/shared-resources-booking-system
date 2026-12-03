# API Contract

The REST contract will be defined after the domain model and use cases are agreed.

Initial endpoints to consider:
- `POST /auth/login`
- `GET /resources`
- `GET /resources/:resourceId`
- `GET /resources/:resourceId/availability?date=YYYY-MM-DD`
- `POST /reservations`
- `GET /me/reservations`
- `POST /reservations/:reservationId/cancel`
- `POST /admin/resources`
- `PATCH /admin/resources/:resourceId`
- `POST /admin/resources/:resourceId/deactivate`

These are proposals, not approved API decisions. Prefer HTTP semantics and consistent error responses. In particular, represent availability collisions as HTTP 409 Conflict.

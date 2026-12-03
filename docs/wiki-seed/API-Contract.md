# API Contract

This is an initial endpoint proposal. Names and response schemas will be finalized after the domain model and authentication design.

## Authentication and profile
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout` (revoke refresh session where applicable)
- `GET /me`
- `PATCH /me`
- `PATCH /users/:userId/role` (ADMIN only; cannot target self)

## Resources and availability
- `GET /resources` (active only for normal catalog)
- `GET /resources/:resourceId`
- `GET /resources/:resourceId/availability?date=YYYY-MM-DD`
- `POST /admin/resources`
- `PATCH /admin/resources/:resourceId`
- `POST /admin/resources/:resourceId/deactivate`
- `DELETE /admin/resources/:resourceId`

## Reservations
- `POST /reservations`
- `GET /me/reservations`
- `POST /reservations/:reservationId/cancel`

## Contract rules
- Derive the current user from authenticated context; do not trust `userId` supplied by Flutter for self-service operations.
- Map a reservation collision to HTTP 409.
- Use a controlled generic error message for other application failures.
- Resource history must be returned from its snapshot when `resourceId` is null.
- Admin-only endpoints must validate role in NestJS, not only in Flutter.

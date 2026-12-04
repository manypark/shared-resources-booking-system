# API Contract

Initial endpoint proposal. Final names and DTO schemas will be agreed after domain modeling.

## Authentication and profile
- `POST /auth/register` - creates USER by default; client-supplied role is rejected/ignored.
- `POST /auth/login`
- `POST /auth/refresh` - rotates refresh token.
- `POST /auth/logout` - revokes current session.
- `GET /me`
- `PATCH /me`

No role-management endpoint exists in the MVP. ADMIN promotion is manual; see `docs/operations/admin-provisioning.md`.

## Reference data
- `GET /departments`
- `GET /resource-categories`

These catalogs are loaded manually by the responsible operator. No catalog CRUD UI is included.

## Resources and availability
- `GET /resources` - ACTIVE only for normal user catalog.
- `GET /resources/:resourceId`
- `GET /resources/:resourceId/availability?date=YYYY-MM-DD`
- `POST /admin/resources`
- `PATCH /admin/resources/:resourceId`
- `POST /admin/resources/:resourceId/deactivate`
- `DELETE /admin/resources/:resourceId` - soft delete (status DELETED); not a physical SQL delete.

Admin resource list returns ACTIVE and INACTIVE, not DELETED.

## Reservations
- `POST /reservations`
- `GET /me/reservations`
- `POST /reservations/:reservationId/cancel`

## Contract rules
- Derive the current user from authenticated context; never trust a client-supplied userId for self-service operations.
- Map reservation collisions to HTTP 409.
- Validate each reservation as a single local-calendar-day interval, minimum 30 minutes, start at least one hour after request time, start within the next 15 days, and end no later than 17:00 local time.
- Do not enforce fixed 30-minute start/end increments; accept minute-level times when the interval satisfies all other rules.
- Multi-day resource use is represented by multiple independent reservation records, one per date.
- Other errors use controlled generic messages.
- Reservation history renders from immutable resource_snapshot.
- Only the reservation creator can cancel; admin role does not bypass this invariant.
- Admin endpoints validate role in NestJS.

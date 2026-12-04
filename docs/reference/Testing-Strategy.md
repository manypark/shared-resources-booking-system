# Testing Strategy

The final test architecture will follow the selected architecture. Initial minimum coverage:

- Domain unit tests: interval validity, 30-minute minimum duration, no fixed slot increments, one-hour lead time, 15-day start horizon, same-day constraint, end-at-17:00 acceptance, end-after-17:00 rejection, weekday/business-hour constraints, cancellation cutoff and creator-only rule.
- Application tests: reservation, cancellation, registration, own-profile update and admin resource management.
- API integration tests: login, refresh rotation/reuse detection, logout, 30-minute idle and 8-hour absolute timeout, profile isolation and authorization.
- Database integration tests: resource status transitions, ON DELETE RESTRICT, immutable reservation snapshot and unique email.
- Concurrency test: parallel overlapping reservation attempts yield exactly one success and a controlled 409 for the other.
- Flutter tests: calendar disables invalid dates, free time selection with minute precision, 30-minute minimum, inline validation for end after 17:00, same-day-only validation, multiple separate bookings across dates, loading overlay, generic toast, conflict refresh, registration without role selector, profile fields, admin resource filters and unavailable-resource state.
- Manual admin provisioning test: promotion affects one selected account and invalidates its existing sessions.

Critical business rules must be testable without UI tests.

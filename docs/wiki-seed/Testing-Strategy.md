# Testing Strategy

The final strategy will be derived from the selected architecture. Initial minimum coverage:

- Domain unit tests: interval validity, 15-day horizon, one-hour lead time, weekday/time-window constraints, cancellation cutoff and creator-only rule.
- Application tests: reservation, cancellation, registration, own-profile update and admin role-change use cases.
- API integration tests: authentication, refresh/logout behavior, profile isolation, RBAC and HTTP error mapping.
- Database integration tests: foreign-key behavior and reservation snapshot persistence.
- Concurrency integration test: simultaneous overlapping booking attempts must yield exactly one success and a controlled 409 for the other.
- Flutter tests: date/time picker disables invalid dates/slots, loading overlay behavior, generic toast, special conflict refresh, user/admin profiles and unavailable-resource state.

Critical business rules must be testable without UI tests.

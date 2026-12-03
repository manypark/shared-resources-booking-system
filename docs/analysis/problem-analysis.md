# ResourceHub - Day 1: Problem Analysis

**Status:** Proposed for Product Owner review. Items marked as assumptions require validation.

## Problem statement

Members of an organization need to find and reserve shared resources (meeting rooms, equipment, or vehicles) without relying on manual coordination or risking double bookings.

**MVP outcome:** an authenticated user can find an active resource, view availability, and create a confirmed reservation. The system guarantees that two confirmed reservations for the same resource cannot overlap.

## Actors

| Actor | Responsibility |
|---|---|
| USER | Browse active resources; create, view and cancel own future reservations |
| ADMIN | Create, edit and deactivate resources |
| System | Enforce time, authorization, availability and consistency rules |

## In scope

- One organization.
- USER and ADMIN roles.
- Login and logout.
- Active resource catalog, search and category filter.
- Resource detail and date-based availability.
- Immediate reservation.
- Own upcoming reservations and history.
- Cancellation before reservation start.
- Admin resource create/edit/deactivate.
- Concurrency-safe prevention of overlapping reservations.

## Out of scope

Multi-tenancy, recurring bookings, supervisor approvals, payments, external calendar sync, push/email/SMS notifications, chat and a separate web admin client.

## Proposed business rules

1. Only active resources accept new reservations.
2. A reservation belongs to one user and one resource.
3. Start must be in the future; end must be later than start.
4. Confirmed reservations for the same resource must not overlap.
5. Use half-open intervals `[start, end)`, so adjacent reservations are allowed.
6. Reservations are immediately confirmed; there is no approval state in the MVP.
7. A user may only read and cancel their own reservations.
8. A user may cancel before the reservation starts; a started or finished reservation cannot be cancelled from the user flow.
9. Deactivation prevents future bookings but preserves the resource and history.
10. Persist instants in UTC and display them in the organization's agreed time zone.
11. Concurrent overlapping booking attempts must result in exactly one confirmed reservation; the other receives a controlled conflict response.

## Assumptions to validate

- Slot granularity: 30 minutes.
- Minimum duration: 30 minutes.
- Booking horizon: 30 days.
- Maximum reservation duration: not yet defined.
- Organization-wide business hours and time zone: not yet defined.
- Whether an admin may inspect/cancel all reservations: not yet defined.
- Whether resources can have maintenance blackout intervals: not yet defined.

## User stories and acceptance criteria

### US-01 - Sign in
As a registered user, I want to sign in so I can access features allowed by my role.

- Valid active credentials authenticate the user and expose role-appropriate navigation.
- Invalid credentials return a generic authentication failure without confirming account existence.
- Non-admin users cannot execute admin operations; backend returns forbidden.
- Logout clears the local session and returns to sign-in.

### US-02 - Browse resources
As a user, I want to browse and filter active resources so I can find a suitable resource.

- Authenticated users see active resources.
- Search filters by partial resource name.
- Category filter returns only resources in the selected category.
- No matches display an empty state and a clear-filters action.
- Inactive resources are excluded from the user catalog.

### US-03 - View availability
As a user, I want to see resource details and available time slots so I can select an interval.

- Selecting a date displays intervals that satisfy booking rules.
- Intervals overlapping confirmed reservations are not offered.
- Intervals outside the booking horizon or duration rules are excluded.
- Times are displayed in the agreed organization time zone.
- Inactive or missing resources cannot proceed to booking.

### US-04 - Create reservation
As a user, I want to reserve an available resource interval so I can secure its use.

- A valid interval on an active resource creates a confirmed reservation associated with the authenticated user.
- Past, zero-length or negative-length intervals are rejected as validation errors.
- An interval that has become occupied is rejected as a conflict; no reservation is created.
- Concurrent overlapping attempts result in exactly one confirmed reservation and one conflict.
- The backend determines the owner and state; the client cannot choose them.

### US-05 - View my reservations
As a user, I want to see upcoming reservations and history so I can manage my commitments.

- The authenticated user sees only reservations belonging to them.
- Future confirmed reservations appear as upcoming.
- Past reservations appear as completed; cancelled reservations retain cancelled status.
- No reservations display an informative empty state.

### US-06 - Cancel reservation
As a user, I want to cancel a future reservation that belongs to me so the resource becomes available again.

- A future reservation owned by the user can be cancelled.
- Another user's reservation cannot be cancelled by this user.
- A reservation that has already started cannot be cancelled through the user flow.
- A cancelled interval becomes eligible for a new reservation.

### US-07 - Manage resources
As an admin, I want to create, edit and deactivate resources so the catalog stays accurate.

- An admin can create a resource with all required fields; it is active by default.
- Required fields are validated in the UI and authoritatively in the API.
- Editing an existing resource updates later catalog/detail queries.
- Deactivation prevents new reservations but preserves historical records.
- A USER cannot create, edit or deactivate resources.

## Initial non-functional requirements

- Security: authentication and backend authorization; tokens/secrets are not stored in plaintext.
- Consistency: no overlapping confirmed reservations for one resource.
- Traceability: retain created/cancelled timestamps and actor identity.
- API errors: distinguish 400, 401, 403, 404 and 409.
- Maintainability: domain rules must not depend on Flutter, controllers or ORM.
- Testing: unit tests for domain rules and integration tests for critical flows, including concurrency.

## Risks and open questions

1. Which resource types fit the MVP: rooms and equipment only, or vehicles too?
2. Do all resources share the same business hours?
3. What are the maximum duration and booking horizon?
4. Can admins inspect/cancel any reservation?
5. What time zone defines the organization?
6. Are adjacent reservations permitted? Proposed answer: yes.
7. Must maintenance/blackout periods block availability?

## Day 1 Definition of Done

- [ ] Problem, actors and expected outcome reviewed.
- [ ] MVP scope and exclusions accepted.
- [ ] Business rules and assumptions clearly separated.
- [ ] Every MVP story has testable acceptance criteria.
- [ ] Permissions, cancellation and concurrency cases identified.
- [ ] Primary USER and ADMIN flows reviewed against screen designs.
- [ ] Initial non-functional requirements documented.
- [ ] Risks and open questions have a disposition.
- [ ] Product Owner accepts the analysis before architecture/design work begins.

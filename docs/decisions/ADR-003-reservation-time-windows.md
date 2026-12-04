# ADR-003: Reglas de intervalos y reservas por día

- Status: Accepted
- Date: 2026-12-03
- Related issues: #4, #5, #17, #23

## Context

ResourceHub needs flexible reservation times without forcing users into fixed half-hour slots. The organization only allows resource use during weekdays from 08:00 to 17:00 in America/Mexico_City. A reservation should not cross the end of a business day. Users may need the same resource across multiple days, such as a vehicle.

## Decision

- Minimum reservation duration: 30 minutes.
- Start and end times are user-selected with minute precision; no fixed 30-minute increment is enforced.
- Reservation start must be at least one hour after creation time.
- Reservation start must be within the next 15 days.
- Every reservation is confined to one local calendar date.
- Allowed dates: Monday-Friday.
- Allowed interval: start >= 08:00 and end <= 17:00, local business time.
- End must be greater than start and duration >= 30 minutes.
- The interval maximum is dynamic: available time from the chosen start until 17:00. There is no separate global duration cap.
- Multi-day resource use is represented by one independent reservation per date; no reservation spans overnight or crosses dates.
- Use half-open intervals [start, end) so adjacent reservations are valid without overlapping.

## Examples

- A reservation scheduled in advance from 12:00 to 17:00 is valid and lasts five hours.
- If the current time is 12:00 when a reservation is created, the one-hour lead-time rule means the earliest start is 13:00, so the maximum remaining booking that day is four hours.
- A reservation from 09:10 to 09:45 is valid (35 minutes), assuming no overlap.
- A reservation from 16:30 to 17:00 is valid.
- A reservation ending at 17:01 is invalid.
- A vehicle needed for Monday, Tuesday and Wednesday is represented by three reservations, one per date. Each must independently meet all rules.

## Alternatives considered

### Fixed 30-minute slots
Rejected because the requirement is to allow arbitrary start/end times; 30 minutes is only the minimum duration.

### Multi-day reservation row
Rejected for the MVP. It complicates daily business-hour validation, availability, cancellation and conflict handling. Separate daily records keep the invariant simple and make each day independently cancellable by its creator.

### One fixed maximum duration (e.g. 5 or 9 hours)
Rejected because the maximum naturally depends on start time and the daily closing time.

## Consequences

- Flutter needs date + start-time + end-time selection and user-facing validation.
- NestJS must validate the same rules regardless of what Flutter sends.
- PostgreSQL overlap protection must work at minute precision; it cannot assume a 30-minute slot grid.
- Multi-day needs produce multiple independent reservations, one per day.
- Availability calculations are scoped to one resource and one local date.

## Revisit when

Revisit only if the organization changes business hours, allows overnight use, or introduces recurring/multi-day booking as a distinct product feature.

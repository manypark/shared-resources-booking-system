# Product Overview

ResourceHub is a mobile application built with Flutter and backed by a NestJS API and one PostgreSQL database. It supports one organization/instance; there is no tenant separation.

## Roles
- USER: register, edit own personal profile, discover active resources, reserve resources, view own history and cancel only own eligible reservations.
- ADMIN: all USER capabilities plus resource administration and visibility of all ACTIVE and INACTIVE resources.

All public registrations create USER by default. ADMIN promotion is a manual, controlled database operation outside the app; there is no role selector or role-management screen.

## Core rules
- Reservation confirmation is immediate.
- Reservations must start at least one hour ahead and within the next 15 days.
- Minimum reservation duration is 30 minutes.
- Start and end times are freely selected with minute precision; no fixed 30-minute increments.
- Each reservation must start and end on the same local date, Monday-Friday, in 08:00–17:00 hours in `America/Mexico_City`.
- End time may be 17:00 but not later; maximum duration is therefore the time remaining until 17:00 for the chosen start.
- Multi-day use (for example, a car for three weekdays) requires one independent reservation per date. There is no overnight or multi-day reservation record.
- Only the reservation creator may cancel, and only when at least 15 minutes remain before start.
- Concurrent overlapping reservations for one resource cannot both succeed.
- Resource lifecycle: ACTIVE, INACTIVE, DELETED. Delete in the app is logical, not physical.
- Each reservation keeps a booking-time resource snapshot so history remains accurate.

See `docs/analysis/problem-analysis.md` for the full functional definition.

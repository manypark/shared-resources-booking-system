# Product Overview

ResourceHub is a mobile application built with Flutter and backed by a NestJS API and one PostgreSQL database. It supports one organization/instance; there is no tenant separation.

## Roles
- USER: register, edit own personal profile, discover active resources, reserve resources, view own history and cancel only own eligible reservations.
- ADMIN: all USER capabilities plus resource administration and visibility of all ACTIVE and INACTIVE resources.

All public registrations create USER by default. ADMIN promotion is a manual, controlled database operation outside the app; there is no role selector or role-management screen.

## Core rules
- Reservation confirmation is immediate.
- Reservations must start at least one hour ahead and within the next 15 days.
- Minimum reservation duration is 30 minutes. Start/end times are freely selected with minute precision, but each reservation must start and end on the same day and end no later than 17:00.
- Availability is Monday-Friday, 08:00-17:00 in `America/Mexico_City`; a multi-day requirement is fulfilled through one independent reservation per day.
- Only the reservation creator may cancel, and only when at least 15 minutes remain before start.
- Concurrent overlapping reservations for one resource cannot both succeed.
- Resource lifecycle: ACTIVE, INACTIVE, DELETED. Delete in the app is logical, not physical.
- Each reservation keeps a booking-time resource snapshot so history remains accurate.

See `docs/analysis/problem-analysis.md` for the full functional definition.

# Product Overview

ResourceHub is a mobile application built with Flutter and backed by a NestJS API and one PostgreSQL database. It supports one organization/instance; there is no tenant separation.

## User roles
- USER: register, view/edit personal profile, discover active resources, make reservations, view own history and cancel only their own eligible reservations.
- ADMIN: all USER capabilities plus resource management, access to active/inactive resources and permission to change another user's role.

## Core product rules
- Reservations are immediate, not subject to approval.
- Reservations must start at least one hour in the future and no more than 15 days ahead.
- Booking availability is Monday-Friday, 08:00-17:00 in the organization's time zone.
- A reservation can only be cancelled by its creator and only if at least 15 minutes remain before it starts.
- Concurrent overlapping reservations for one resource cannot both succeed.
- Resource categories map to predefined SVG assets.
- Historical reservations remain readable after a resource is deleted.

See `docs/analysis/problem-analysis.md` for the full functional definition.

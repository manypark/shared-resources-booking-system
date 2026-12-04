# ResourceHub - MVP Mobile Screen Specification

The visual direction is approved. This file defines screen behavior for implementation. The current Figma SVG reference pack is v4; screen 03 uses free start/end time selectors rather than a preset slot grid.

## User flow
1. Register (role assigned by system; no role selector).
2. Sign in.
3. Browse active resources.
4. Open resource detail and inspect availability.
5. Review and confirm reservation.
6. View reservation history and cancel own eligible reservations.
7. View/edit own profile.

## Admin flow
1. Sign in as ADMIN.
2. View/edit personal profile.
3. Inspect all ACTIVE and INACTIVE resources.
4. Create, edit, deactivate or soft-delete resources.

## Screen inventory

| ID | Screen | Description | Story |
|---|---|---|---|
| 01 | Login | Email/password sign-in | US-01 |
| 02 | Register | All required personal fields, department catalog, password and confirmation; role assigned as USER by API | US-08 |
| 03 | Resource catalog | Search/filter ACTIVE resources, category SVG | US-02 |
| 04 | Resource detail & availability | Weekday calendar, 08:00–17:00, 15-day horizon and 1h lead time | US-03 |
| 05 | Reservation confirmation | Summary and confirm action | US-04 |
| 06 | My reservations | Upcoming/history, snapshot-based resource display, cancel only >=15 min before start | US-05, US-06 |
| 07 | Admin resource catalog | All ACTIVE and INACTIVE resources; no DELETED resources | US-07 |
| 08 | Resource create/edit | Shared form; name/category, optional location only for Room; delete action in edit mode performs soft delete; no capacity | US-07 |
| 09 | Resource unavailable | Centered SVG and unavailable message for INACTIVE/DELETED/missing resource | US-03 |
| 10 | User profile | All personal information; owner edits personal fields; role read-only | US-08 |
| 11 | Admin profile | Personal information plus all ACTIVE/INACTIVE resources | US-08 |

There is no in-app screen for changing a user's role. New users are always USER. ADMIN promotion is a controlled manual database operation.

## Global interaction patterns

### Loading overlay
Keep the current screen visible with a blocking overlay and animation while an operation is in progress. Disable repeated submissions.

### Toasts
- Generic toast for ordinary failures.
- Reservation conflict (HTTP 409): indicate the slot was just reserved, refresh availability and show it as occupied.
- Refresh-token failure: clear local session and redirect to login.

### Date/time picker
- Disable Saturday and Sunday.
- Disable dates before the one-hour lead-time threshold and dates whose reservation start would exceed 15 days.
- Let the user select start and end times freely with minute precision; do not force 30-minute increments.
- Minimum duration is 30 minutes.
- The selected interval must start and end on the same local date and remain inside Monday-Friday 08:00–17:00.
- End time cannot exceed 17:00. If the user selects a later time, display a clear inline validation message (for example: “La reserva debe finalizar a más tardar a las 17:00”) and prevent submission.
- Do not offer intervals that overlap existing reservations.
- If a resource is needed on multiple days, create one independent reservation per date; no overnight or multi-day interval is allowed.
- API repeats every validation.

### Resource categories and icons
A category comes from a controlled catalog mapped to one SVG. No free-form category and no capacity field.

### Room location
Show optional location only when category = Room. Hide and omit it for other categories.

### Resource deletion/history
Delete means soft delete: resource status becomes DELETED, hidden from catalog and admin active/inactive list. Reservation retains resource FK and immutable booking-time snapshot. A detail route for DELETED/INACTIVE resource shows Resource Unavailable; historical reservation remains readable.

## Visual review checklist
- [x] Overall visual direction approved.
- [x] Register does not offer role selector.
- [x] All personal fields are required.
- [x] USER and ADMIN profile views are distinct.
- [x] Admin profile shows all ACTIVE/INACTIVE resources, never DELETED.
- [x] Resource form has no capacity and only Room shows optional location.
- [x] Delete action performs soft delete.
- [x] Resource Unavailable state exists.
- [x] Calendar disables weekends and dates outside 15-day/1-hour window.
- [x] Time selection uses free start/end minute values, with a minimum of 30 minutes and end no later than 17:00.
- [x] Multi-day needs use separate reservations, one per date.
- [x] Conflict toast refreshes availability.
- [x] Loading uses an overlay.

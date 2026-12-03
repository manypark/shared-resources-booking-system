# ResourceHub - MVP Mobile Screen Specification

This file is the source of truth for screen scope. Figma reference assets are versioned separately and imported for visual review.

## User flow

1. Register or sign in.
2. Browse active resources.
3. Open resource details and inspect availability.
4. Review and confirm a reservation.
5. View reservation history and cancel own eligible reservations.
6. View/edit own profile.

## Admin flow

1. Sign in as ADMIN.
2. View/edit personal profile.
3. Inspect active and inactive resources.
4. Create, edit, deactivate or delete resources.
5. Open the role-management capability to change another user's role.

## Screen inventory

| ID | Screen | Description | Story |
|---|---|---|---|
| 01 | Login | Email/password sign-in | US-01 |
| 02 | Register | Personal data, department, role policy, password | US-08 |
| 03 | Resource catalog | Search/filter active resources, category SVG | US-02 |
| 04 | Resource detail & availability | Weekday calendar and times 08:00–17:00, 15-day horizon, 1h lead time | US-03 |
| 05 | Reservation confirmation | Summary and confirm action | US-04 |
| 06 | My reservations | Upcoming/history, cancel only >=15 min before start | US-05, US-06 |
| 07 | Admin resource catalog | Active/inactive resources | US-07 |
| 08 | Resource create/edit | Same form; name/category, optional location for Room only; delete action in edit mode; no capacity | US-07 |
| 09 | Resource unavailable | Centered SVG and unavailable message for inactive/deleted/missing resource | US-03 |
| 10 | User profile | Personal information; editable by owner, role read-only | US-08 |
| 11 | Admin profile | Personal information plus active/inactive resources | US-08 |

## Global interaction patterns

### Loading overlay
Do not navigate to standalone loading pages. Keep the current screen visible with a blocking overlay and animation while an operation is in progress. Disable repeated submissions while the overlay is active.

### Toasts
- Use a generic error toast for ordinary failures.
- Reservation conflict (HTTP 409) is special: indicate the selected slot was just reserved, refresh availability and display the occupied interval.
- Refresh-token failure clears local session and redirects to login.

### Date/time picker
- Disable Saturday and Sunday.
- Disable dates before the one-hour minimum lead time and beyond 15 days.
- Offer only reservation intervals fully within Monday–Friday 08:00–17:00.
- Do not offer overlapping intervals.
- The API must repeat all validation; Flutter filtering is UX only.

### Resource categories and icons
A category is selected from a controlled catalog and maps to one known SVG asset. The UI must not allow free-form category names. Capacity is not part of the product and must not appear.

### Room location
The resource form shows an optional location field only when category = Room. For other categories, hide the field and omit it from submitted data.

### Deleted resource history
User reservation history must render resource details from the immutable reservation snapshot when the original resource no longer exists. The detail route for the removed resource shows the Resource Unavailable screen instead of failing.

## Visual review checklist

- [ ] Registration form and role policy are clear and secure.
- [ ] USER and ADMIN profile views are distinct and correct.
- [ ] Admin profile shows active and inactive resource list.
- [ ] Resource create/edit uses one form and displays Delete only in edit mode.
- [ ] Category determines SVG; no capacity field exists.
- [ ] Room-only location is optional.
- [ ] Resource Unavailable state exists.
- [ ] Calendar disables weekends and dates outside the 15-day/1-hour window.
- [ ] Time options are inside 08:00–17:00 and skip occupied slots.
- [ ] Conflict toast refreshes the availability.
- [ ] Loading is an overlay, never a separate loading page.

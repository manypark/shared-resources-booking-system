# ResourceHub - MVP Mobile Screen Reference

The initial screen pack is a 7-screen SVG reference set, 390 x 844 px, intended for import into Figma Design and further refinement.

## User flow

1. Sign in.
2. Browse resources.
3. Open resource details and inspect availability.
4. Review and confirm the reservation.
5. View and manage own reservations.

## Admin flow

1. Open administration.
2. Browse current resources.
3. Create or edit a resource.

## Screen inventory

| ID | Screen | Related story |
|---|---|---|
| 01 | Sign in | US-01 |
| 02 | Resource catalog | US-02 |
| 03 | Resource detail and availability | US-03 |
| 04 | Reservation confirmation | US-04 |
| 05 | My reservations | US-05, US-06 |
| 06 | Admin resource list | US-07 |
| 07 | New/edit resource form | US-07 |

## Review checklist

- [ ] Navigation and back behavior are clear.
- [ ] Loading, error, empty and success states are specified.
- [ ] Date/time selection and timezone presentation are clear.
- [ ] Unavailable slots are visibly distinct from available slots.
- [ ] Reservation conflict (HTTP 409) has a clear recovery path.
- [ ] Cancel action requires confirmation.
- [ ] Admin-only actions are not presented to USER.
- [ ] Components and spacing are consistent.

The SVG files are distributed separately in the ChatGPT deliverable `resourcehub_pantallas_figma_svg.zip`. The repository document serves as the review specification; import the SVG package into Figma to inspect and adjust visual details.

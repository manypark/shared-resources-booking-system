# Domain Glossary

| Term | Meaning |
|---|---|
| Resource | A shared item/place that can be reserved. |
| Resource category | Controlled catalog entry mapped to a predefined SVG asset. |
| Department | Controlled catalog entry selected in the user profile. |
| Reservation | A user's confirmed allocation of one resource for one local calendar day and a time interval. |
| Reservation duration | Elapsed time between start and end; minimum 30 minutes. |
| Booking horizon | Maximum 15-day look-ahead for a reservation start. |
| Daily booking window | Monday-Friday, 08:00–17:00 in America/Mexico_City. |
| Overlap | Two intervals share at least one instant. |
| Multi-day use | Multiple independent reservation records, one for each date; no single reservation crosses midnight. |
| Creator | User who created the reservation; only this user can cancel it. |
| ACTIVE resource | Visible in the user catalog and bookable. |
| INACTIVE resource | Visible to admins but not bookable. |
| DELETED resource | Soft-deleted resource hidden from catalog/admin list but retained in the database. |
| Resource snapshot | Immutable data captured at booking time to preserve the booking's historical display. |
| Access token | Short-lived JWT sent to protected API endpoints. |
| Refresh token | Rotating credential used to obtain a new access token within an active session. |
| Idle timeout | Maximum period without authenticated activity before session expiry. |
| Absolute timeout | Maximum session life regardless of activity. |

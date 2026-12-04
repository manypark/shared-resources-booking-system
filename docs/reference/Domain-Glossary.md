# Domain Glossary

| Term | Meaning |
|---|---|
| Resource | A shared item/place that can be reserved. |
| Resource category | Controlled catalog entry mapped to a predefined SVG asset. |
| Department | Controlled catalog entry selected in the user profile. |
| Reservation | A user's confirmed allocation of a resource for a time interval. |
| Availability | Valid intervals satisfying business hours, booking horizon and conflict rules. |
| Overlap | Two intervals share at least one instant. |
| Creator | User who created the reservation; only this user can cancel it. |
| ACTIVE resource | Visible in the user catalog and bookable. |
| INACTIVE resource | Visible to admins but not bookable. |
| DELETED resource | Soft-deleted resource hidden from catalog/admin list but retained in the database. |
| Resource snapshot | Immutable data captured at booking time to preserve the booking's historical display. |
| Access token | Short-lived JWT sent to protected API endpoints. |
| Refresh token | Rotating credential used to obtain a new access token within an active session. |
| Idle timeout | Maximum period without authenticated activity before session expiry. |
| Absolute timeout | Maximum session life regardless of activity. |

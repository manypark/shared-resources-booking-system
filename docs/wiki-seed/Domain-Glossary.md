# Domain Glossary

| Term | Meaning |
|---|---|
| Resource | A shared item/place that can be reserved. |
| Resource category | Controlled catalog entry mapped to one predefined SVG asset. |
| Department | Controlled catalog entry selected in the user profile. |
| Reservation | A user's confirmed allocation of a resource for a time interval. |
| Availability | Valid intervals that satisfy business hours, booking horizon and conflict rules. |
| Overlap | Two intervals share at least one instant in time. |
| Creator | User who created the reservation; only this user can cancel it. |
| Inactive resource | A resource that remains in the admin catalog but cannot receive new reservations. |
| Deleted resource | A resource removed from the catalog; existing reservations retain an immutable resource snapshot. |
| Resource snapshot | Immutable display data captured when a reservation is created, so history remains readable after resource deletion. |
| Access token | Short-lived JWT used to call protected API endpoints. |
| Refresh token | Credential used to renew an expired access token. |

This glossary is provisional until the domain model is designed and reviewed.

# ResourceHub - Open Product Decisions

Decisions below must be resolved before architecture is finalized or implementation begins in the affected area.

| ID | Topic | Recommended default | Why it matters |
|---|---|---|---|
| PD-01 | Public registration role | New registrations become USER; an existing ADMIN grants ADMIN to another user | Prevents privilege escalation |
| PD-02 | Refresh token lifetime | Define an explicit lifetime (e.g. 30 days) and rotation/revocation rules; keep refresh tokens in secure storage | Defines session security and lifecycle |
| PD-03 | Access JWT lifetime | User requested 2 days. Reconsider shorter lifetime for production | A stolen access token remains usable until expiry |
| PD-04 | Reservation length and increments | Choose a minimum duration and allowed time increments (e.g. 30-minute increments) | Needed to render slots and validate server-side |
| PD-05 | 15-day horizon | Clarify whether reservation start or reservation end must fall within the next 15 days | Boundary validation |
| PD-06 | Catalog administration | Load category and department records through seeds/manual maintenance for MVP; no free-text UI | Controlled values and SVG mapping |
| PD-07 | Profile requiredness | Confirm whether address and phone are mandatory | Registration/profile validation |
| PD-08 | Resource deletion | Delete resource row; set reservation.resource_id NULL and render immutable snapshot (name/category/icon/location) | Preserves history without broken joins |
| PD-09 | Meaning of resource form | Interpret the name/category/room-location form as resource creation/editing, not a reservation form | Avoids incorrect domain fields |
| PD-10 | Admin resource list | Show all active and inactive resources to any ADMIN, unless it should be limited to resources created by that admin | Defines admin visibility |

## Important interpretation

“Minimum 1 hour before” is interpreted as a minimum lead time: a reservation start must be at least one hour after the current instant. It does **not** define a one-hour minimum reservation duration. That duration and slot increment remain separate decisions.

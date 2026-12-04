# ADR-001: Política de autenticación y duración de sesión

- Status: Accepted
- Date: 2026-12-03
- Related issues: #2, #39

## Context

ResourceHub is a private-group mobile app containing personal profile data and allowing resource reservations. Access tokens should not remain usable for long periods if leaked. Refresh credentials must be protected and sessions must expire on the server, not only in Flutter.

OWASP does not define one universal JWT or refresh-token TTL. Its OAuth2 Cheat Sheet recommends short-lived access tokens and protecting refresh tokens through sender-constraining or rotation. Its Session Management Cheat Sheet describes common idle-timeout ranges of 15-30 minutes for low-risk applications and 4-8 hours as an absolute timeout for a full office workday.

References:
- OWASP OAuth2 Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/OAuth2_Cheat_Sheet.html
- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html

## Decision

ResourceHub adopts:
- Access JWT lifetime: 10 minutes.
- Server-side idle session timeout: 30 minutes since last authenticated activity.
- Server-side absolute session timeout: 8 hours from login, regardless of activity.
- Refresh token expiry must not exceed the 8-hour absolute session deadline; refresh is also rejected after the 30-minute idle timeout.
- Refresh token rotation: issue a new refresh token on each successful refresh and immediately invalidate the previous token.
- Refresh-token reuse detection: if a previously rotated token is presented again, revoke the affected token family/session.
- Server-side session registry/revocation; logout revokes the session.
- Flutter stores tokens only in platform secure storage and centralizes refresh so concurrent API calls share one refresh operation.
- If refresh fails for any reason, including connectivity failure, Flutter clears local tokens and navigates to login, as required by the product.
- If the app process is terminated while refresh is in progress, a persistent in-progress marker is checked on next launch; if still present, the local session is cleared.

The 10-minute JWT value is a project decision chosen to implement OWASP's short-lived-token guidance; it is not a numeric value mandated by OWASP.

## Consequences

Benefits:
- A stolen access JWT has a shorter validity window.
- Refresh-token replay can be detected through rotation.
- Idle and absolute expiry are enforced by the server.
- Sessions can be revoked independently of access-token expiry.

Trade-offs:
- The user may need to sign in again after 30 minutes of inactivity or 8 hours absolute.
- A transient network failure during refresh also ends the local session by explicit product requirement.
- Rotation requires storing server-side session/token-family state and handling a single refresh operation in Flutter.

## Revisit when

Revisit if the app's sensitivity, user activity pattern or operational risk changes. Any longer session should be an explicit security/usability decision.

---
description: "ADR-004: Telegram WebView session transport for MVP."
status: active
owner: architecture
last_updated: 2026-04-28
source_of_truth:
  - .memory-bank/adrs/ADR-004-telegram-webview-session.md
  - .memory-bank/contracts/security-and-platform.md
  - doc/ARCHITECTURE.md
---
# ADR-004: Telegram WebView Session Transport

## ADR Status
accepted

## Context
FT-001 requires Telegram Mini App authentication and a server session before onboarding can continue. The session mechanism must work inside Telegram WebView while preserving MVP security defaults: raw Telegram `initData` must not be logged or persisted, and client-side token storage must not become an auth secret store.

Browser-accessible token storage is a poor MVP default for a Mini App because XSS or injected script would expose bearer credentials. The project already treats Telegram auth payloads and session tokens as sensitive platform data.

## Decision
For MVP, the preferred session transport is a server-issued opaque session id stored in an HTTP-only cookie when the deployed Telegram WebView supports the required cookie round trip.

The cookie must be:
- `HttpOnly` so Mini App JavaScript cannot read the session id.
- `Secure` and served only over HTTPS.
- `SameSite=None` for Telegram WebView embedding compatibility unless target deployment evidence proves `Lax` is sufficient without breaking the Mini App auth flow.
- scoped narrowly to the API host/path that needs the session.

The backend remains authoritative for session lookup, rotation, revocation and TTL. Successful Telegram re-auth rotates the session id. Logout invalidates the server-side session.

MVP explicitly blocks storing access tokens, refresh tokens or opaque session tokens in `localStorage`. `sessionStorage` and regular JavaScript-readable cookies are not approved fallback storage for bearer credentials by this ADR.

If prototype/manual deployment testing proves that HTTP-only `Secure` cookies cannot be used reliably in the target Telegram WebView environment, implementation of `/auth/telegram` must stop at an ADR gate. A replacement ADR must define and approve the fallback, including threat model, storage location, token lifetime, refresh/rotation, CSRF/XSS mitigations, logging rules and tests. Until that ADR is accepted, bearer-token fallback implementation is blocked.

## Consequences
- `TASK-W0-010` implements Telegram auth/session against the cookie-first path as the working default per implementation decision; target deployment must still include cookie round-trip evidence before production readiness is claimed.
- `TASK-FT001-001` is satisfied by the `TASK-W0-010` implementation evidence and no longer blocks downstream auth/session-dependent work.
- Auth code must not introduce `localStorage` token persistence.
- Security tests should assert no raw `initData` logging and no token-bearing response body where cookie session issuance is expected.
- Deployment/runbook work must include a cookie round-trip check before considering Telegram auth production-ready.

## Alternatives
- Store bearer token in `localStorage`: rejected for MVP because it exposes the session to JavaScript and conflicts with the security/platform contract.
- Return bearer token and keep it only in memory: not accepted as default because refresh, reload and WebView lifecycle behavior require more design; may be proposed only through the fallback ADR gate if cookies are impossible.
- Use Telegram `initData` as the session on every request: rejected because `initData` is sensitive, bounded by `auth_date`, and must not become a repeatedly logged or transported session secret.

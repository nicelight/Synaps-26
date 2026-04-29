---
description: Adversarial security/session verification report for TASK-W0-010.
status: final
---
# TASK-W0-010 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- No disciplined-but-wrong security/session implementation was found in the reviewed code surface.

## Reviewed Surface
- Specs/contracts: `security-and-platform.md`, `api-contract.md`, `ADR-004`, `FT-001`, `EndpointMap` auth section, W0/W1/W3 backlog auth sections.
- Protocols/artifacts: `.protocols/TASK-W0-010/*`, `.tasks/TASK-W0-010/*`.
- Code/tests: `backend/src/platform/auth/**`, `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts`, onboarding `operation_id` compatibility code, `tests/integration/auth-session.test.mjs`.

## Findings
- Telegram initData HMAC validation matches Telegram WebApp rules: data-check-string excludes `hash`, sorts key/value pairs, derives secret as HMAC-SHA256 key `WebAppData` over bot token, then validates the data-check-string with timing-safe hex comparison.
- `auth_date` has a bounded TTL and rejects future/stale data with generic `TELEGRAM_AUTH_INVALID`. No one-time replay store exists; this is acceptable for the current contract because replay is bounded by Telegram `auth_date` TTL and session rotation on re-auth, but it remains an explicit assumption.
- Auth responses/errors do not return raw `initData`, Telegram hash, bot token or session token. Auth failure `details` are `{}` and messages are public-safe.
- Cookie issuance/clear uses `HttpOnly`, `Secure`, `SameSite=None`, `Path=/api/v1`; logout revokes the server-side session and returns a clearing cookie.
- Session extraction reads only the configured cookie and verifies presence, revocation and TTL/absolute TTL against the session store. No bearer/header/localStorage/sessionStorage fallback was introduced.
- Snake_case `operation_id` compatibility only normalizes the existing API field into the same idempotency key/hash path and does not weaken actor/operation scoping or mismatch behavior.
- Downstream unblocking is justified only for direct auth/session prerequisites: docs preserve production Telegram WebView cookie round-trip evidence as a deployment readiness gate, not as an implementation blocker.

## Missing Tests / Residual Risks
- `tests/integration/auth-session.test.mjs` does not currently include an explicit stale `auth_date` negative test, despite verification/docs claiming stale-boundary coverage. The implementation has the TTL check; add the test in follow-up hardening.
- Session rotation on successful Telegram re-auth is implemented by issuing a new session id, but there is no test asserting the old session is revoked or superseded. This is a contract hardening gap, not a current semantic failure for this unblocker.
- No runtime logging path was introduced in the reviewed code, so raw initData logging risk is low; future HTTP adapter wiring should keep body logging disabled/redacted.

## Verification Evidence
- PASS: `npm run typecheck`
- PASS: `npm run test:integration`

## Counterproposal / Escalation
- No rollback or runtime code change is recommended.
- Add follow-up tests for stale `auth_date`, future `auth_date`, session rotation/re-auth behavior and explicit `Path=/api/v1` clear/set assertions before production hardening.

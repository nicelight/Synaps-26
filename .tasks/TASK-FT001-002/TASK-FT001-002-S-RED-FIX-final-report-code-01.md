---
description: Red verification semantic-fail fix report for TASK-FT001-002.
status: final
---
# TASK-FT001-002 Red Fix Report

## Scope
- Owning slice: `account-and-character-onboarding`.
- Contour: User.
- Layers touched: application, domain, tests.
- Excluded: endpoint wiring, Telegram auth/session and UI.

## Fixes
- Added application-level in-memory idempotency semantics for the non-persistent onboarding helper: same actor/operation replay returns the original result; same actor/operation with a different create intent fails with `IDEMPOTENCY_MISMATCH`.
- Expanded request fingerprint coverage to include `accountId`, `characterId`, `telegramUserId`, `telegramUsername`, `nickname`, `gender`, `uploadedAvatarUrl`, `geoConsentGranted`, `startingStatusRef` and `actorCanSetSystemGender`.
- Narrowed nickname safety checks so common Telegram username underscores are accepted while path, HTML, SQL, URL, code-like and markdown-like shapes remain rejected.

## Tests Added
- Replay with same `operation_id` and same payload.
- Mismatch with same `operation_id` and divergent create intent.
- Request hash divergence for all material create inputs.
- Telegram username fallback with underscores.
- Unsafe path/HTML/SQL/code/markdown-like nickname shapes.

## Verification
- `npm run lint` PASS.
- `npm run typecheck` PASS.
- `npm test` PASS.
- `npm run db:verify` PASS against configured PostgreSQL/PostGIS database.

## Semantic Verdict
- semantic-fail resolved for TASK-FT001-002 red-verification findings.

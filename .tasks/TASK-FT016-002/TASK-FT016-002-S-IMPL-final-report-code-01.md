---
description: Code implementation report for TASK-FT016-002.
status: final
---
# TASK-FT016-002 Code Report

## Summary
- Added backend realtime map viewport subscription primitives and `/api/v1/realtime/map-viewport` handler with cookie-session auth, opaque subscription ids, bbox/zoom validation and replacement semantics.
- Red-fix: viewport `subscription_id` is now server-issued, bound to the authenticated `sessionId` and `characterId`, and delivery/replay authorization checks the current owner record instead of only checking id existence.
- Added deny-by-default active viewport topic authorization composition and a safe `RealtimePublisher` adapter that validates approved outbox event contracts before appending to the realtime event store.
- Added frontend helpers for cookie-credential viewport subscription requests without client-supplied subscription ids and reconnect cursor preservation.

## Changed Code
- `backend/src/platform/realtime-sse/index.ts`
- `frontend/src/platform/realtime/index.ts`
- `tests/realtime/sse.test.mjs`

## Changed Docs / Artifacts
- `.protocols/TASK-FT016-002/*`
- `.tasks/TASK-FT016-002/TASK-FT016-002-S-IMPL-final-report-code-01.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/architecture/codebase-baseline.md`
- `.memory-bank/changelog.md`

## Security Notes
- Session identity comes only from the HTTP-only cookie session and server-side `resolveCharacterId` hook.
- Topic authorization remains delivery-time and deny-by-default; map viewport topics require an active subscription record owned by the subscriber's current session and character.
- Historical replay after viewport replacement filters inactive or no-longer-owned viewport topics before serialization.
- Cross-session `subscription_id` reuse is not accepted as an authorization capability because client-supplied ids are ignored and prior topic authorization is revoked on replacement.
- Payloads are still checked through existing outbox allowlist and global forbidden-field contracts; no exact coordinates, auth payloads or sensitive fields were introduced.
- No business visibility rules, Redis, external broker, queue or DB migration was added.

## Verification
- PASS: `npm run build && node --test tests/realtime/sse.test.mjs`
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`
- DB verify not run: no DB changes.
- SEMANTIC-FAIL RESOLUTION: resolved by server-issued session/character-bound viewport subscription ids plus regression tests for cross-session hijack and old-topic replay after replacement.

---
description: Code implementation report for TASK-FT016-001.
status: final
---
# TASK-FT016-001 Code Report

## Summary
- Added backend platform realtime SSE primitives for cookie-session authentication, character-session boundary resolution, cursor/`Last-Event-ID` reconnect, expired-cursor resync-required envelope and safe SSE serialization from allowlisted payloads.
- Added deny-by-default delivery-time topic authorization with a narrow self-topic default and explicit `authorizeTopic` hook for existing slice contract authorization functions.
- Added frontend platform realtime helpers for cursor URL construction and resync detection.

## Changed Code
- `backend/src/platform/realtime-sse/index.ts`
- `backend/src/index.ts`
- `frontend/src/platform/realtime/index.ts`
- `frontend/src/index.ts`
- `tests/realtime/sse.test.mjs`
- `tests/smoke.test.mjs`
- `package.json`

## Security Notes
- SSE auth uses the existing HTTP-only cookie session extraction and returns `SSE_AUTH_REQUIRED` with empty error details for unauthenticated requests.
- Realtime serialization reuses outbox allowlist/forbidden-field checks before data is formatted as `text/event-stream`.
- Unauthorized topic payloads are filtered before serialization, so the SSE body does not contain unauthorized event ids, topic keys or message ids.
- No business visibility rules were implemented in realtime; callers must provide authorization hooks from owning slices/contracts.

## Verification
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`
- DB verify not run: no DB changes.

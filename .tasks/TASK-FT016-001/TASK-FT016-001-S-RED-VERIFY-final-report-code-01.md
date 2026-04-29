---
description: Adversarial security/semantic verification report for TASK-FT016-001.
status: final
---
# TASK-FT016-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- No disciplined-but-wrong realtime/security implementation was found in the reviewed code surface.

## Reviewed Surface
- Specs/contracts: `FT-016`, `EP-005`, `IMPL-FT-016`, `security-and-platform.md`, `api-contract.md`, `mutation-contract.md`, `EndpointMap` realtime section and `doc/ARCHITECTURE.md` realtime/internal-event contours.
- Protocols/artifacts: `.protocols/TASK-FT016-001/*`, `.tasks/TASK-FT016-001/*` and `TASK-W0-010` implementation/docs/red-verify reports.
- Code/tests: `backend/src/platform/realtime-sse/index.ts`, `frontend/src/platform/realtime/index.ts`, `tests/realtime/sse.test.mjs`, platform outbox payload contract helpers and event payload contract tests under `tests/integration/contracts/events/*`.

## Findings
- SSE does not accept unauthenticated requests: `handleRealtimeSseRequest` extracts only the HTTP-only cookie session, verifies it through `verifyAuthSession`, resolves character id from the server-side session hook and returns `SSE_AUTH_REQUIRED` with empty details when either session or character is absent.
- Cookie/session is not confused with client-provided character identity: no request/query/body character id is accepted by the realtime handler; the subscriber character comes only from `resolveCharacterId(session)`.
- Topic authorization is deny-by-default at delivery time. The only platform default is the narrow `character:{subscriber.characterId}:self` topic; every other topic requires the explicit `authorizeTopic` hook and is filtered before serialization.
- Unauthorized payloads are not leaked: filtered events do not appear in `result.events` or serialized SSE body, including event ids, topic keys and message ids.
- Forbidden payload fields are rejected before SSE serialization through `assertPayloadAllowlist` plus recursive `assertForbiddenFieldsAbsent`; event contract tests cover nested `verifiedLocation`, `initData` and `accessToken` cases.
- Cursor and `Last-Event-ID` replay do not leak old unauthorized events: known cursors list only later events and still apply delivery-time topic auth; unknown/expired cursors return only `realtime.resync_required` instead of replaying historical data.
- Resync semantics match FT-016: expired cursor produces `SSE_CURSOR_EXPIRED` payload and frontend helper treats `realtime.resync_required` as the resync trigger for query reload.
- Realtime platform code does not embed product business rules: viewport, chat, family, congress and case-grant decisions remain in slice-level topic authorization helpers/contracts or future hooks.
- Frontend realtime helper stores no token and adds no bearer/localStorage/sessionStorage fallback; it only constructs the cookie-authenticated SSE URL with optional encoded cursor.

## Residual Risks / Hidden Assumptions
- The self-topic shortcut trusts event producers to emit correct `character:{id}:self` topic keys and safe payloads. This is acceptable for the current platform primitive because producer contracts validate topic shape and payload safety, but future durable outbox integration should preserve producer contract checks.
- `TASK-FT016-001` intentionally does not implement `/realtime/map-viewport` state or durable outbox consumption. Those are follow-up scopes and must keep delivery-time authorization, viewport replacement semantics and cursor replay authorization intact.
- `realtime.resync_required` uses a generic `character:self` topic in the response envelope. It is generated only after successful auth and contains no private data, so this is not a leak, but it should not be treated as a subscribable normal topic later.

## Verification Evidence
- PASS: `npm run build`.
- PASS: `node --test tests/realtime/sse.test.mjs`.
- PASS: `node --test tests/integration/contracts/events/*.mjs`.

## Counterproposal / Escalation
- No rollback or runtime code change is recommended.
- In `TASK-FT016-002`/durable outbox integration, add regression tests that combine real slice authorizers with cursor replay across authorization changes, especially viewport replacement and membership/grant revocation.

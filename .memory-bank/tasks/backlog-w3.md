---
description: Wave W3 operations, extensions and realtime task cards for Synaps MVP backlog.
status: draft
---
# W3 Operations, Extensions And Realtime

## Scheduler Refresh 11
- `TASK-FT015-002` is confirmed `done` with implementation gates, red-fix and red-verification R2 `semantic-pass` evidence.
- The previous Telegram Update DTO/`update_id` blocker is closed: accepted webhook updates require a normal plain object with an own numeric safe-integer `update_id >= 0`; invalid shapes fail closed with safe errors; duplicate/old update ids ACK without duplicate dispatch.
- W3 has no ready, planned, blocked or in-progress cards remaining.

## Scheduler Refresh 10
- `TASK-FT013-004` is confirmed `done` with implementation gates and red-verification `pass`; admin chat search/read scope is no longer a scheduler blocker.
- `TASK-FT015-002` remains the only blocked item. Exact remaining question: define the Telegram webhook Update DTO accepted for dispatch, including required `update_id` semantics, whether callback-like objects without `update_id` are rejected or supported, and whether duplicate/old `update_id` idempotency/dedup is required before outbound dispatch wiring.
- No W3 task is promoted to `ready` by this scheduler refresh.

## Scheduler Refresh 09
- Auth/session/account blocker is closed by `TASK-W0-010`; `TASK-FT012-001/002/003`, `TASK-FT013-001/002/003` and `TASK-FT016-001/002/003` are `done` with PASS/red-verification PASS or resolved R2 evidence.
- Superseded by `TASK-ADMIN-CHAT-SEARCH-DECISION`: `TASK-FT013-004` admin chat search security gate is resolved. `TASK-FT015-002` remains blocked despite closed listed dependencies because the Telegram Update DTO/`update_id` validation precondition from red verification is unresolved.
- No W3 task is promoted to `ready` by this scheduler refresh.

## Decision Refresh TASK-ADMIN-CHAT-SEARCH-DECISION
- `TASK-FT013-004` is promoted to `ready` because the user decision defines admin chat search/read over retained `glade`, `whisper`, `district` and `congress` content.
- `TASK-FT015-002` remains blocked; the Telegram Update DTO/`update_id` validation precondition is unchanged.


### TASK-FT012-001 — Reports Domain And API
- TASK-ID: TASK-FT012-001
- Status: done
- Wave: W3
- Feature: FT-012
- REQs: REQ-017, REQ-021, REQ-023
- Depends on: TASK-W0-001, TASK-W0-002, TASK-W0-008, TASK-FT001-001, TASK-FT001-002
- Note: auth/session plus Account/Character foundation dependency is satisfied by `TASK-W0-010`, `TASK-FT001-001` and `TASK-FT001-002`.
- Touched files: `backend/src/slices/moderation-and-safety/**`, `frontend/src/features/moderation/**`, `tests/moderation/**`
- Tests: report lifecycle, target required, description required, idempotency, outbox/audit
- Verify: report creates operational object for moderation
- Docs: `.memory-bank/tasks/plans/IMPL-FT-012.md`, `.memory-bank/changelog.md`

### TASK-FT012-002 — Blocks And Map Visibility Contract
- TASK-ID: TASK-FT012-002
- Status: done
- Wave: W3
- Feature: FT-012
- REQs: REQ-017, REQ-005
- Depends on: TASK-FT012-001, TASK-FT002-002
- Touched files: `backend/src/slices/moderation-and-safety/**`, `backend/src/slices/map-presence/**`, `tests/moderation/**`
- Tests: block graph, unblock, self-block denial, blocked map hiding with shared-chat exception
- Verify: blocked character is hidden except already shared conversations
- Docs: `.memory-bank/tasks/plans/IMPL-FT-012.md`, `.memory-bank/changelog.md`

### TASK-FT012-003 — Moderator Report Context Grants
- TASK-ID: TASK-FT012-003
- Status: done
- Wave: W3
- Feature: FT-012
- REQs: REQ-017, REQ-026, REQ-027
- Depends on: TASK-W0-006, TASK-FT012-001
- Touched files: `backend/src/slices/moderation-and-safety/application/**`, `backend/src/platform/audit/**`, `tests/security/moderation-access/**`
- Tests: case-bound context grant, expiry, audit, role denial
- Verify: moderator sees only conversations where reporter already participates and only within grant scope
- Docs: `.memory-bank/runbooks/moderation-case-access.md`, `.memory-bank/changelog.md`
- Result: implemented case/grant-bound message retrieval via safe adapters with active grant/report/actor/role/TTL checks, redacted DTOs and `moderation.context_viewed` audit draft; broad chat search remains absent.

### TASK-FT013-001 — Admin RBAC And Role Changes
- TASK-ID: TASK-FT013-001
- Status: done
- Wave: W3
- Feature: FT-013
- REQs: REQ-018, REQ-021, REQ-027
- Depends on: TASK-W0-001, TASK-W0-002, TASK-W0-008, TASK-FT001-001, TASK-FT001-002
- Note: auth/session/account foundation dependency is satisfied by `TASK-W0-010`, `TASK-FT001-001` and `TASK-FT001-002`.
- Touched files: `backend/src/slices/admin-geo-and-roles/**`, `backend/src/platform/rbac/**`, `tests/admin/**`
- Tests: admin-only role update, moderator cannot appoint moderators, audit, idempotency
- Verify: non-admin admin endpoint calls are rejected
- Docs: `.memory-bank/tasks/plans/IMPL-FT-013.md`, `.memory-bank/changelog.md`
- Result: implemented session-RBAC admin role update foundation with actor-scoped `operation_id` idempotency, `account.roles_updated` outbox draft, admin audit draft and admin geo mutation foundation that reuses FT-004 district/spot validation; no broad chat search, DB migration or UI was added.

### TASK-FT013-002 — Admin Character Changes
- TASK-ID: TASK-FT013-002
- Status: done
- Wave: W3
- Feature: FT-013
- REQs: REQ-018, REQ-003, REQ-024
- Depends on: TASK-FT013-001, TASK-FT001-002
- Touched files: `backend/src/slices/admin-geo-and-roles/application/**`, `frontend-admin/src/features/characters/**`, `tests/admin/**`
- Tests: admin gender `bot`, enlightened flag, audit, public DTO redaction
- Verify: ordinary user cannot assign `bot` gender or `просвященный`
- Docs: `.memory-bank/tasks/plans/IMPL-FT-013.md`, `.memory-bank/changelog.md`
- Result: implemented admin-only character gender and enlightened mutations with session RBAC, actor-scoped `operation_id` idempotency, safe `character.profile_updated`/`character.enlightened_updated` outbox drafts, admin audit drafts, public DTO redaction and a minimal Web Admin character adapter; no broad chat search, DB migration or moderator escalation was added.

### TASK-FT013-003 — Admin Geo Commands And UI
- TASK-ID: TASK-FT013-003
- Status: done
- Wave: W3
- Feature: FT-013
- REQs: REQ-018, REQ-012, REQ-021
- Depends on: TASK-FT013-001, TASK-FT004-001, TASK-W0-005
- Touched files: `backend/src/slices/admin-geo-and-roles/**`, `frontend-admin/src/features/geo/**`, `tests/admin-geo/**`
- Tests: create/update/disable city/district/spot, validation contract use, grouped list e2e
- Verify: `/admin/geo/*` cannot bypass FT-004 geo invariants
- Docs: `.memory-bank/tasks/plans/IMPL-FT-013.md`, `.memory-bank/changelog.md`
- Result: implemented admin city route handling, admin geo grouped locations read contract and minimal Web Admin geo adapter; district/spot mutations continue to reuse FT-004 validation, moderator can read but not mutate, audit/idempotency/outbox drafts remain safe, and no broad chat search or DB migration was added.

### TASK-FT013-004 — Admin Chat Search
- TASK-ID: TASK-FT013-004
- Status: done
- Wave: W3
- Feature: FT-013
- REQs: REQ-018, REQ-026, REQ-027
- Depends on: TASK-W0-006, TASK-FT013-001
- Touched files: `backend/src/slices/admin-geo-and-roles/**`, `frontend-admin/src/features/chat-search/**`, `tests/security/chat-search/**`
- Tests: approved scope, retention, redaction, audit and RBAC tests
- Verify: `/admin/chat-search` requires allowlisted reason and non-empty case-insensitive query, returns max `20` matches with `10` before/`10` after context, redacts sensitive data and audits without raw query/hash/content
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`
- Result: implemented admin-only in-memory/adapted `/admin/chat-search` foundation across retained `glade`, `whisper`, `district` and `congress` text with allowlisted reason, non-empty case-insensitive query, max `20` matches, `10` before/after context, retention/hold filtering, sensitive redaction and audit-commit-before-content response behavior; moderators remain denied from broad search and existing case-grant endpoints are unchanged.

### TASK-FT014-001 — Mini-Game Foundation Models
- TASK-ID: TASK-FT014-001
- Status: done
- Wave: W3
- Feature: FT-014
- REQs: REQ-019
- Depends on: TASK-W0-001, TASK-W0-002, TASK-FT002-001, TASK-FT004-001
- Touched files: `backend/src/slices/local-minigame-foundation/domain/**`, `backend/src/db/migrations/**`, `tests/mini-games/**`
- Tests: definitions, rooms, sessions, participants model and no gameplay/reward fields
- Verify: foundation entities exist without resource economy or datasets
- Docs: `.memory-bank/tasks/plans/IMPL-FT-014.md`, `.memory-bank/changelog.md`

### TASK-FT014-002 — Mini-Game Room Lifecycle
- TASK-ID: TASK-FT014-002
- Status: done
- Wave: W3
- Feature: FT-014
- REQs: REQ-019, REQ-021
- Depends on: TASK-FT014-001, TASK-W0-008
- Touched files: `backend/src/slices/local-minigame-foundation/**`, `tests/mini-games/**`
- Tests: create/join/start/leave/cancel, verified-location eligibility, social spot rule, idempotency
- Verify: `display_location` is never accepted for eligibility
- Docs: `.memory-bank/tasks/plans/IMPL-FT-014.md`, `.memory-bank/changelog.md`

### TASK-FT014-003 — Mini-Game UI Trust Warnings
- TASK-ID: TASK-FT014-003
- Status: done
- Wave: W3
- Feature: FT-014
- REQs: REQ-019
- Depends on: TASK-FT014-002, TASK-W0-003
- Touched files: `frontend/src/features/mini-games/**`, `tests/e2e/mini-games/**`
- Tests: restricted trust warning for self/opponent and no participation block e2e
- Verify: warning appears but MVP participation is allowed
- Docs: `.memory-bank/tasks/plans/IMPL-FT-014.md`, `.memory-bank/changelog.md`

### TASK-FT015-001 — Telegram Webhook Foundation
- TASK-ID: TASK-FT015-001
- Status: done
- Wave: W3
- Feature: FT-015
- REQs: REQ-020, REQ-023, REQ-027
- Depends on: TASK-W0-001
- Touched files: `backend/src/slices/telegram-notifications/presentation/**`, `backend/src/platform/config/**`, `tests/telegram/**`
- Tests: webhook secret validation, generic auth failure, no secret logging
- Verify: invalid Telegram webhook secret is rejected
- Docs: `.memory-bank/tasks/plans/IMPL-FT-015.md`, `.memory-bank/changelog.md`

### TASK-FT015-002 — Outbound Notification Dispatch
- TASK-ID: TASK-FT015-002
- Status: done
- Wave: W3
- Feature: FT-015
- REQs: REQ-020, REQ-021, REQ-027
- Depends on: TASK-W0-007, TASK-W0-008, TASK-FT015-001
- Touched files: `backend/src/slices/telegram-notifications/application/**`, `backend/src/platform/outbox/**`, `tests/telegram/**`
- Tests: matrix category tests, recipient authorization, payload allowlist, rate limit/opt-out
- Verify: only approved notification matrix categories send messages
- Docs: `.memory-bank/tasks/plans/IMPL-FT-015.md`, `.memory-bank/changelog.md`
- Result: user decision resolved the Telegram Update DTO blocker; implementation tightens webhook input to required numeric `update_id`, rejects missing/nonnumeric values with safe envelopes, and deduplicates duplicate/old `update_id` before dispatch. Matrix outbound category adapters remain intentionally deferred beyond this webhook dispatch-boundary task. Verification passed: `npm run lint`, `npm run typecheck`, `npm test`.

### TASK-FT016-001 — SSE Connection And Cursor Lifecycle
- TASK-ID: TASK-FT016-001
- Status: done
- Wave: W3
- Feature: FT-016
- REQs: REQ-022, REQ-023, REQ-027
- Depends on: TASK-W0-001, TASK-W0-002, TASK-FT001-001, TASK-FT001-002
- Note: authenticated cookie session extraction is available; this card still owns SSE connection and delivery-time topic authorization behavior.
- Touched files: `backend/src/platform/realtime-sse/**`, `frontend/src/platform/realtime/**`, `tests/realtime/**`
- Tests: SSE auth, reconnect with cursor, expired cursor resync-required response
- Verify: unauthenticated SSE request is rejected
- Docs: `.memory-bank/tasks/plans/IMPL-FT-016.md`, `.memory-bank/changelog.md`

### TASK-FT016-002 — Topic Filtering And Map Viewport Subscription
- TASK-ID: TASK-FT016-002
- Status: done
- Wave: W3
- Feature: FT-016
- REQs: REQ-022, REQ-024, REQ-027
- Depends on: TASK-FT016-001, TASK-FT002-002
- Touched files: `backend/src/platform/realtime-sse/**`, `backend/src/slices/map-presence/**`, `tests/realtime/**`
- Tests: topic auth, viewport constraints, unauthorized historical replay denial
- Verify: subscriber receives only own/authorized/map viewport topics
- Docs: `.memory-bank/tasks/plans/IMPL-FT-016.md`, `.memory-bank/changelog.md`
- Result: implemented cookie-session `/realtime/map-viewport` subscription state, viewport validation, active viewport topic authorizer composition, safe `RealtimePublisher` adapter from approved outbox drafts to SSE store and frontend viewport/reconnect helpers; delivery remains deny-by-default and no DB/Redis/broker or realtime-owned business rules were added.

### TASK-FT016-003 — RealtimePublisher Outbox Integration
- TASK-ID: TASK-FT016-003
- Status: done
- Wave: W3
- Feature: FT-016
- REQs: REQ-021, REQ-022, REQ-024, REQ-027
- Depends on: TASK-W0-008, TASK-FT016-002
- Touched files: `backend/src/platform/realtime-sse/**`, `backend/src/platform/outbox/**`, `tests/contracts/events/**`
- Tests: per-event payload allowlists, forbidden fields, authorized delivery, no Redis/queue usage
- Verify: Realtime transports events without owning domain rules
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`
- Result: implemented a minimal platform outbox-to-realtime bridge using explicit `EventPayloadContract` registry and pending outbox records; missing contracts or forbidden payloads fail closed before SSE exposure, authorized delivery still uses existing delivery-time topic auth and no Redis/queue/broker, DB migration, token fallback or realtime-owned business rules were added.

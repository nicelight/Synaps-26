---
description: Лог изменений Memory Bank.
status: active
---
# Changelog

## [2026-12-16] Очистка чернового планирования
- Карточки FT и TASK, прежний бэклог, планы и отчёты удалены из рабочей копии. [История до очистки](https://github.com/nicelight/Synaps-26/tree/55f1dc184e96316036cef33a49a3db7920ffbd41)

## [2026-04-29] PROJECT-FIXES Platform Durable Runtime Stores
- Added minimal Postgres-shaped durable store boundaries for auth sessions, Telegram webhook update high-watermark deduplication and outbox event metadata while preserving in-memory stores as default/test implementations.
- Added `0012_platform_durable_runtime_stores` migration shape for `auth_sessions`, `telegram_update_dedup` and missing outbox delivery metadata columns.
- Recorded residuals: production pool wiring, realtime subscription durability, outbox worker lifecycle and role-change/session rotation policy remain follow-up work.

## [2026-04-29] PROJECT-FIXES DTO Drift Alignment
- Formalized API success status-code policy, common chat send response shape and public SSE envelope `topic_key`/`created_at` naming in `doc/EndpointMap.md` and API/realtime specs after review-05 DTO drift findings.
- Aligned district chat send response and SSE envelope implementation/tests with the updated contracts; broader route availability gaps remain planned/foundation per `EndpointMap`.

## [2026-04-29] PROJECT-FIXES Docker Deploy And CI Foundation
- Added minimal Docker/Compose deployment foundation for the current backend runtime: Node app image, PostgreSQL/PostGIS service, app healthcheck and migration smoke command documented in `doc/DEPLOYMENT.md`.
- Added GitHub Actions CI gates for `npm ci`, lint, typecheck and full test run.
- Closed the Docker/CI/deploy pipeline finding at foundation level; hardened production platform, frontend hosting/WebView smoke and durable store hardening remain residual work.

## [2026-04-29] PROJECT-FIXES Migration Runner Ledger
- Added `schema_migrations` ledger reads to `runMigrations` so `up` reruns skip already-applied migrations instead of replaying non-idempotent SQL.
- Added a production `db:migrate` package script backed by a small `psql` CLI runner and regression tests for partial/full applied-set skips.
- Residual production-readiness work remains for isolated CI/staging database provisioning and broader deploy automation.

## [2026-04-29] PROJECT-FIXES CSRF Origin Guard
- Added a minimal platform HTTP origin guard for state-changing session-cookie requests: configured allowed origins are checked from `Origin` or `Referer`, missing/evil origins fail with a safe error envelope, and Telegram webhook secret handling remains compatible.
- Documented `CSRF_ALLOWED_ORIGINS` in env configuration and security contract; added HTTP bootstrap regression coverage for allowed origin, missing/evil origin and public GET behavior.
- Residual production work remains for full deploy CORS policy validation, real Telegram WebView cookie/origin evidence and durable/session-store hardening.

## [2026-04-29] PROJECT-FIXES Audit Persistence Foundation
- Added a durable `audit_events` migration and platform audit store foundation with actor/action/reason/target/safe metadata/created_at shape for admin and moderation audit records.
- Added optional injected audit-store commits to admin chat search and moderation context-read route boundaries while preserving existing in-memory callback tests.
- Added migration, store-shape and route-boundary tests; residual production work remains for full PostgreSQL HTTP wiring, audit-before-adapter-read semantics across all commands and audit retention jobs.

## [2026-04-29] PROJECT-FIXES Frontend Browser Shells
- Added dependency-free browser shell bootstraps for Mini App and Web Admin root entries: static HTML entrypoints load compiled ES modules from `dist/`, auto-mount once into `#app`, clear root content before rendering and expose explicit mount functions for tests/local embedding.
- Mini App shell renders the existing map presence renderer with safe demo map/spots state and CSS; Web Admin shell renders existing geo, character and chat-search adapters with a minimal operations dashboard.
- Added e2e coverage for exported browser mount functions and replace-not-append root rendering. Verification: `npm run lint`, `npm run typecheck` and `npm run test:e2e` passed; full `npm test` is blocked by pre-existing status route metadata drift in `tests/integration/status-selection-application.test.mjs`.

## [2026-04-29] PROJECT-FIXES Endpoint Contract Reconciliation
- Reconciled safe API contract drift: documented existing/foundation route surfaces for auth logout, admin city disable, moderation report context grants and family invite reject in `doc/EndpointMap.md`.
- Clarified that `EndpointMap` remains a target MVP contract map and that rows without exported backend route metadata are planned/foundation, not currently wired HTTP runtime promises.
- Added lightweight route metadata governance coverage so exported backend route metadata must be mentioned in `EndpointMap`.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-11
- Refreshed scheduler-only backlog state from recent implementation, red-fix and red-verification R2 evidence for `TASK-FT015-002`; the Telegram Update DTO/`update_id` blocker is closed.
- Confirmed final queue counts: `ready=0`, `planned=0`, `blocked=0`, `done=59`, `failed=0`, `in_progress=0`; ready queue is empty and no unresolved implementation scheduler blocker remains.
- Updated autonomous status terminal state to `SUCCESS`; residual production WebView cookie evidence and future durable Bot API delivery/idempotency remain follow-up risks, not current scheduler blockers.

## [2026-04-29] TASK-FT015-002 Red-Fix Telegram Webhook DTO Shape
- Resolved the red-verification semantic-fail in `parseTelegramWebhookUpdate`: accepted updates now require a normal plain object with an own numeric safe-integer `update_id >= 0`; inherited/prototype `update_id`, arrays, `null`, `Date` and custom-prototype payloads fail closed.
- Added regression coverage for inherited/custom-prototype and non-object-shape payloads with safe `TELEGRAM_WEBHOOK_INVALID` envelopes, no dispatch and no sensitive payload leakage.
- Preserved secret validation order, duplicate/old update ACK semantics and no outbound Telegram Bot API side effects. Verification passed: `npm run lint`, `npm run typecheck`, `npm test`.

## [2026-04-29] TASK-FT015-002 Telegram Update DTO And Dedup
- Resolved the Telegram Update DTO blocker from `TASK-FT015-001` red verification using the user decision: accepted webhook updates require numeric safe-integer `update_id`; missing/nonnumeric update ids are rejected with safe `TELEGRAM_WEBHOOK_INVALID` envelopes.
- Added in-slice update-id high-watermark dedup before the dispatch boundary: duplicate or older update ids are ACKed without duplicate dispatch; valid new updates dispatch once through an injectable no-op-by-default boundary.
- Updated EndpointMap, FT-015 docs, security contract, implementation plan, backlog and codebase baseline. Full outbound notification matrix delivery remains deferred beyond this safe webhook dispatch-boundary foundation. Verification passed: `npm run lint`, `npm run typecheck`, `npm test`.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-10
- Refreshed scheduler-only backlog state from recent implementation and red-verification reports for `TASK-FT013-004`, `TASK-FT005-004`, `TASK-FT006-003` and `TASK-FT011-002`; all four are confirmed `done` with PASS/semantic-pass evidence.
- Updated autonomous status and wave backlog notes: ready queue remains empty, counts are `ready=0`, `planned=0`, `blocked=1`, `done=58`, `failed=0`, `in_progress=0`.
- Closed the admin/moderation operational-access blockers and preserved only `TASK-FT015-002` as blocked on the unresolved Telegram Update DTO/`update_id` validation contract before outbound dispatch wiring.
- Recorded the exact remaining question: whether `update_id` is required for every accepted Telegram webhook update, whether callback-like objects without `update_id` are rejected or supported, and whether duplicate/old `update_id` idempotency/dedup is required before dispatch.

## [2026-04-29] TASK-FT011-002 Congress Operational Access
- Added congress-owned infrastructure adapters into the common admin chat search foundation and existing FT-012 moderation case-grant context retrieval.
- Admin broad congress search now inherits allowlisted reason, required query, max `20` matches, `10` before/after context, retention/redaction and audit rules; moderator broad congress search remains denied.
- Added security regression coverage for admin congress search, bounded moderator congress case-grant context, active elder normal access and non-member/public bypass denial; no DB migration, public route or break-glass expansion was added.
- Updated backlog: `TASK-FT011-002` moved to `done`; ready queue is empty. Red-verification remains a separate downstream step.

## [2026-04-29] TASK-FT006-003 Whisper Operational Access
- Added whisper-owned infrastructure adapters into the common admin chat search foundation and existing FT-012 moderation case-grant context retrieval.
- Admin broad whisper search now inherits allowlisted reason, required query, max `20` matches, `10` before/after context, retention/redaction and audit rules; moderator broad whisper search remains denied.
- Added security regression coverage for admin whisper search, expired media URL redaction, bounded moderator whisper case-grant context and normal-user participant-only privacy; no public route bypass, DB migration or break-glass expansion was added.
- Updated backlog: `TASK-FT006-003` moved to `done`; remaining ready queue is `TASK-FT011-002`.

## [2026-04-29] TASK-FT005-004 Glade Admin Search Integration
- Added glade-owned infrastructure adapters into the common admin chat search foundation and existing FT-012 moderation case-grant context retrieval.
- Admin broad glade search now uses the shared allowlisted reason, required query, max `20` matches, `10` before/after context, retention/redaction and audit contract; moderator broad glade search remains denied.
- Added security regression coverage for glade admin search, expired media URL redaction and bounded moderator case-grant glade context; no DB migration, new backend bypass or broad moderator search endpoint was added.
- Updated backlog: `TASK-FT005-004` moved to `done`; remaining ready queue is `TASK-FT006-003`, `TASK-FT011-002`.

## [2026-04-29] TASK-FT013-004 Admin Chat Search
- Added `admin-geo-and-roles` admin-only chat search foundation for retained `glade`, `whisper`, `district` and `congress` text through local adapter/in-memory contracts because durable chat search persistence is not present.
- Enforced allowlisted reason, required non-empty case-insensitive query, max `20` matches, `10` before/after context, retention/hold filtering, sensitive redaction and audit-commit-before-content behavior without raw query/hash/content in audit payloads.
- Added minimal Web Admin chat-search adapter and security tests for RBAC, validation, retention, redaction, audit safety and audit fail-closed behavior; moderators still have no broad search and must use existing report/case-grant paths.
- Updated backlog: `TASK-FT013-004` moved to `done`; remaining ready queue is `TASK-FT005-004`, `TASK-FT006-003`, `TASK-FT011-002`. DB verify is skipped because no DB migration/schema changed.

## [2026-04-29] TASK-ADMIN-CHAT-SEARCH-DECISION
- Recorded the user decision that admins can search/read retained `glade`, `whisper`, `district` and `congress` chats through constrained audited admin search, while moderators can read only through report/case grants.
- Updated security/runbook/EndpointMap, spec backlog and FT-005/FT-006/FT-011/FT-012/FT-013 task docs with allowlisted reason, required non-empty case-insensitive query, max `20` matches, `10` before/`10` after context, sensitive redaction and audit without raw query/hash/content.
- Promoted `TASK-FT005-004`, `TASK-FT006-003`, `TASK-FT011-002` and `TASK-FT013-004` to `ready`; kept `TASK-FT015-002` blocked on the unchanged Telegram Update DTO/`update_id` validation precondition.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-09
- Refreshed scheduler-only backlog state from PASS/red-verification evidence for `TASK-W0-010`, `TASK-FT001-003`, `TASK-FT012-001/002/003`, `TASK-FT013-001/002/003` and `TASK-FT016-001/002/003`.
- Recorded the user decision that HTTP-only cookie session is the accepted working default: missing production Telegram WebView cookie round-trip evidence remains a deployment-readiness risk, not an implementation scheduler blocker.
- Kept ready queue empty with counts `ready=0`, `planned=0`, `blocked=5`, `done=54`, `failed=0`, `in_progress=0`.
- Preserved blockers for approved-scope/case-grant operational access (`TASK-FT005-004`, `TASK-FT006-003`, `TASK-FT011-002`, `TASK-FT013-004`) and Telegram Update DTO/`update_id` validation (`TASK-FT015-002`).

## [2026-04-29] TASK-FT016-003 RealtimePublisher Outbox Integration
- Added platform outbox record/store helpers and explicit event payload contract registry for pending outbox processing.
- Added `publishPendingOutboxEventsToRealtime`: pending records are published only through the safe `RealtimePublisher` after resolving a per-event `EventPayloadContract`; missing contracts and invalid/forbidden payloads fail closed and are not appended to the SSE event store.
- Added integration contract tests for approved authorized SSE delivery, missing-contract denial and forbidden nested payload rejection; existing delivery-time topic auth, server-issued owner-bound viewport subscriptions, cookie-session posture and no-business-rules-in-realtime boundary remain unchanged.
- Updated backlog: `TASK-FT016-003` moved to `done`; ready queue is empty. DB verify is skipped because no DB migration/schema changed.

## [2026-04-29] TASK-FT016-002 Topic Filtering And Map Viewport Subscription
- Red-fix: resolved the viewport subscription semantic-fail by making `subscription_id` server-issued, session/character-bound and reverse-indexed for delivery-time authorization; client-supplied ids are ignored and replacement revokes the previous topic authorization.
- Added regression tests for cross-session `subscription_id` hijack denial and old-topic cursor replay denial after replacement.
- Added `realtime-sse` viewport subscription state and `/api/v1/realtime/map-viewport` handler using HTTP-only cookie session auth, opaque subscription ids, bbox/zoom validation and replacement semantics requiring query resync.
- Added active `map:viewport:{subscription_id}` delivery-time authorization composition plus a safe `RealtimePublisher` adapter from approved `OutboxEventDraft` contracts into the realtime event store; realtime still does not own map/chat/business visibility rules and no Redis, external broker or DB change was added.
- Extended frontend realtime helpers for cookie-credential viewport subscription requests and reconnect cursor preservation; extended `tests/realtime/sse.test.mjs` for topic auth, viewport constraints, unauthorized replay denial and publisher delivery. Updated backlog: `TASK-FT016-002` done and `TASK-FT016-003` ready.
- Verification: focused `npm run build && node --test tests/realtime/sse.test.mjs` passed; final full gates recorded in `.protocols/TASK-FT016-002/verification.md`. DB verify was skipped because no DB migration/schema changed.

## [2026-04-29] TASK-FT016-001 SSE Connection And Cursor Lifecycle
- Added `realtime-sse` platform primitives for HTTP-only cookie-session SSE auth, character-session resolution hook, cursor/`Last-Event-ID` reconnect, expired-cursor `realtime.resync_required` behavior and safe `SseEventEnvelope` serialization from allowlisted payloads.
- Added deny-by-default delivery-time topic authorization with a narrow self-topic default and explicit hook for existing slice topic authorization contracts; no product business rules, Redis, queues or external brokers were added.
- Added minimal frontend realtime URL/resync helpers and `tests/realtime/sse.test.mjs`; `npm test` now includes realtime tests. Updated backlog: `TASK-FT016-001` done and `TASK-FT016-002` ready.
- Verification: `npm run lint`, `npm run typecheck` and `npm test` passed. DB verify was skipped because no DB migration/schema changed.

## [2026-04-29] TASK-FT013-003 Admin Geo Commands And UI
- Added `admin-geo-and-roles` admin geo location read contract, city mutation handler metadata and grouped `/admin/geo/locations` response shaping by city and district.
- Added minimal `frontend-admin/src/features/geo/**` action/list adapter for grouped locations and geo map actions; no `/admin/chat-search`, break-glass UI, public admin-only field leak or moderator mutation path was added.
- Extended admin tests for create/update/disable city/district/spot, FT-004 validation reuse, actor-scoped `operation_id` mismatch/replay, audit/outbox safety, moderator read/no-mutate behavior and grouped Web Admin list rows.
- Verification: `npm run lint`, `npm run typecheck`, `npm run build`, focused admin tests and `npm test` passed. DB verify was skipped because no DB migration/schema changed.

## [2026-04-29] TASK-FT013-002 Admin Character Changes
- Added `admin-geo-and-roles` admin-only character gender and enlightened mutations with session RBAC, actor-scoped `operation_id` idempotency, safe `character.profile_updated`/`character.enlightened_updated` outbox drafts and admin audit drafts.
- Added public character DTO redaction so admin-only `enlightened` is not exposed and `bot` gender is masked as `system` for public profile output; ordinary users and moderators cannot use the admin character mutation path.
- Added minimal `frontend-admin/src/features/characters/**` action contracts and extended `tests/admin/admin-geo-and-roles.test.mjs`; updated backlog and implementation baseline. No DB migration, broad chat search or moderator escalation was added.
- Verification: `npm run build`, `npm run lint`, `npm run typecheck`, focused admin tests and `npm test` passed; DB verify was skipped because no DB migration/schema changed.

## [2026-04-29] TASK-FT013-001 Red-Fix Admin Geo Disable Semantics
- Resolved the red-verification semantic-fail for admin geo disable commands: district/spot disable now requires `state: "disabled"` and rejects active-state disable requests before producing response/outbox/audit drafts.
- Added regression coverage for district disable with active state, spot disable with active state, disabled-state outbox/audit payloads and district disable idempotency preservation.
- Verification: `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-29] TASK-FT013-001 Admin RBAC And Role Changes
- Added `admin-geo-and-roles` application/presentation foundation for session-RBAC admin account role updates with actor-scoped `operation_id` idempotency, safe `account.roles_updated` outbox drafts and admin audit drafts.
- Added admin geo city/district/spot mutation foundation that reuses FT-004 district/spot validation before audit/outbox drafting; no persistence migration, Web Admin UI, admin character special-field mutation or broad chat search was added.
- Added `tests/admin/admin-geo-and-roles.test.mjs` plus `npm run test:admin`; updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md), [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md) and [.memory-bank/testing/index.md](testing/index.md). `TASK-FT013-001` moved to `done`; `TASK-FT013-002` and `TASK-FT013-003` moved to `ready`.
- Verification: `npm run lint`, `npm run typecheck` and `npm test` passed; DB verify was skipped because no DB migration/schema changed.

## [2026-04-29] TASK-FT012-003 Red-Fix Audited Context Reads
- Resolved the red-verification semantic-fail for moderator report context reads: the route boundary now requires audit commit and fails closed before returning content if audit commit fails.
- Moved context-read audit intent construction ahead of adapter retrieval and kept final `result_count` in the committed audit draft.
- Redacted expired media previews in addition to body/URL fields; regression tests cover route audit commit preservation and expired media preview redaction.
- Verification: `npm run build`, `npm run lint`, `npm run typecheck` and `npm test` passed; DB verify was not run because no DB migration/schema change was introduced.

## [2026-04-29] TASK-FT012-003 Moderator Report Context Grants
- Added `moderation-and-safety` application/presentation support for case/grant-bound moderator context retrieval: active report-context grants are revalidated for actor, role, TTL, report status, conversation scope and retention window before any message DTO is returned.
- Added safe per-source adapter tests across glade, whisper, district and congress contexts; DTOs redact exact location/auth data and expired media URLs, while successful access returns a `moderation.context_viewed` audit draft.
- Added `npm run test:security` and wired it into `npm test`; updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md) and [.memory-bank/testing/index.md](testing/index.md): `TASK-FT012-003` moved to `done`.
- Verification: targeted build/security/moderation tests plus `npm run lint`, `npm run typecheck` and `npm test` passed; DB verify was not run because no DB migration/schema change was introduced.

## [2026-04-29] TASK-FT012-002 Blocks And Map Visibility Contract
- Added moderation block-graph visibility decision semantics for active viewer/candidate blocks, removed blocks and shared-conversation exceptions.
- Updated `map-presence` viewport visibility hooks so blocked characters are hidden from map results unless the candidate is already in a shared conversation with the viewer; no broad chat search or staff browsing surface was added.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT012-002` moved to `done`.
- Verification: targeted build/tests passed during implementation; full gates recorded in `.protocols/TASK-FT012-002/verification.md`.

## [2026-04-29] TASK-FT012-001 Red-Fix Report Context Grant Scope
- Resolved the red-verification semantic-fail for report-context grant creation: grant scope is now validated against report evidence and cannot include arbitrary conversation ids or unrelated participant ids.
- Added app-level regression coverage for arbitrary conversation injection, unrelated participant injection and valid attached conversation scope; `moderation_case_grants` migration now has a DB trigger enforcing report-context conversation/participant scope and `24h` TTL.
- Updated task/protocol evidence and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md) with the tightened grant behavior.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT012-001 Reports Domain And API
- Added `moderation-and-safety` domain/application/presentation contracts for reports, blocks/unblocks, moderator report status and bounded report-context grant foundation with actor-scoped `operation_id`, safe `report.*`/`character.*` outbox drafts and audit-event drafts.
- Added minimal platform RBAC session helpers and moderation-owned migration `0010_moderation_and_safety` for `reports`, `character_blocks` and `moderation_case_grants`; broad chat search and break-glass UI remain absent.
- Added moderation unit/integration/event/security/e2e coverage and updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT012-001` moved to `done`; `TASK-FT012-002` and `TASK-FT012-003` promoted to `ready`.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT001-003 Onboarding UI Flow
- Added `frontend/src/features/onboarding/**` for Telegram Mini App onboarding/auth integration: `/api/v1/auth/telegram` cookie-session handoff, required profile/geo/status flow state, safe error rendering, geo-denial copy/animation and mobile safe-area HTML/CSS.
- Added `tests/e2e/onboarding/onboarding-flow.test.mjs` covering blocked map access until onboarding completion, cookie credentials without bearer/local token storage, snake_case `operation_id` compatibility, starting status command integration and safe errors.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT001-003` moved to `done`; ready queue now excludes FT-001 onboarding.
- `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-29] TASK-W0-010 Telegram Cookie Session Unblocker
- Implemented platform auth/session primitives for Telegram Mini App `initData` signature validation, HTTP-only `Secure; SameSite=None` session cookie issue/extract/clear, in-memory test session store and `/api/v1/auth/telegram` route/controller contract with generic public-safe errors and no token-bearing response body.
- Added `tests/integration/auth-session.test.mjs` for signed initData, cookie attributes, session extraction/revocation, anti-leak error envelope and snake_case `operation_id` compatibility for onboarding creation.
- Updated FT-001/ADR/security contract/backlog docs: `TASK-W0-010` and `TASK-FT001-001` are done; `TASK-FT001-003`, `TASK-FT012-001`, `TASK-FT013-001` and `TASK-FT016-001` are ready. Production Telegram WebView cookie round-trip evidence remains deployment readiness evidence, not an implementation blocker.
- `npm run lint`, `npm run typecheck` and `npm test` passed. DB verification was not run because no DB changes were made.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-08
- Refreshed scheduler-only backlog state from PASS/red-verification evidence for `TASK-FT009-003` and UI-only `TASK-FT010-002`.
- Recorded `TASK-FT010-002` task-card drift resolution: backend command/domain/audit semantics are covered by `TASK-FT010-001`; Family Governance UI completed under `TASK-FT010-002`; duplicate UI card `TASK-FT010-003` is closed as satisfied without promoting audit/downstream work.
- Kept ready queue empty and preserved auth/session/cookie, admin/moderation/case access, Telegram Update DTO/`update_id`, and realtime auth/topic gates as blockers.
- Updated autonomous status to `HALT_BLOCKING_QUESTIONS` because no executable ready tasks remain and remaining work requires explicit gate resolution.

## [2026-04-29] TASK-FT010-002 Family Governance UI
- Added `frontend/src/features/family-governance/**` for mobile-first Telegram Mini App governance UI state: elder-only proposals/ballots, council validity, threshold copy, terminal vote history and injected-client ballot command requiring `operation_id`.
- Added `tests/e2e/family-governance/family-governance-ui.test.mjs` covering elder-only UI, blocked council restore flow, terminal states, safe command payload and no private location/auth/direct-geolocation leaks.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT010-002` moved to `done` after UI-scope verification PASS; task-card/backend-scope drift is recorded in `.protocols/TASK-FT010-002/context.md`.
- `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-29] TASK-FT009-003 Red-Fix System Family Seed Determinism
- Resolved the red-verification semantic-fail for `familyFoundationSeedSql`: canonical replay is now a no-op for `updated_at`, and `tag = 'STATE'` conflicts restore canonical `systemFamilySeed.id` plus canonical values.
- Added regression coverage in `tests/integration/family-foundation-seed.test.mjs`, `tests/db/verify-db.mjs` and `tests/db/migrations.test.mjs` for conditional upsert shape, stale conflict restoration and replay timestamp stability.
- Updated task/protocol evidence and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md) with the deterministic seed behavior.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT009-003 Backend System Family Seed
- Added family-foundation-owned seed SQL for the `Государство` system family as `state`, exposed through `backend/src/db/seeds/family-foundation.ts` and backend exports.
- Added deterministic integration/DB verification coverage proving the seed contract and that new MVP family creation defaults to `white`.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md), [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT009-003` moved to `done` after full task-card verification PASS.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT009-003 Family UI Scope
- Added frontend `family` Mini App UI contracts with exactly-five-founder creation state, invite accept/reject actions, leave request/cancel/completed state display, elder/member role labels and safe injected clients requiring `operation_id`.
- Added e2e/static family UI coverage for mobile-safe rendering, command payloads, privacy exclusions and no governance/congress/admin/direct-geolocation UI.
- `npm run lint`, `npm run typecheck` and `npm test` passed for the requested frontend scope.
- Backlog remains `in_progress` because the original task-card includes backend system family seed verification, while this run explicitly forbids backend changes.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-07
- Refreshed scheduler-only backlog state from PASS/red-verification PASS reports for `TASK-FT009-002`, `TASK-FT010-001` and `TASK-FT011-001`.
- Promoted `TASK-FT009-003` and `TASK-FT010-002` to `ready` because all dependencies are done and no explicit unresolved blocker/security/spec gate applies to those cards.
- Kept auth/session/cookie, admin/moderation, unresolved Telegram Update DTO and realtime auth/topic gates blocked or non-ready.

## [2026-04-29] TASK-FT011-001 Red-Fix Congress Idempotency Access
- Resolved the red-verification semantic-fail for congress send idempotency: same-payload replay now requires current active family elder access before returning stored message/outbox content, while divergent payload reuse still returns `IDEMPOTENCY_MISMATCH` based on stable client intent.
- Updated congress send fingerprinting to exclude mutable server-derived access context and added regression tests for replay after elder removal/member leave plus mismatch after access loss.
- Strengthened `congress_chat_messages` persistence guard to require active family state and added DB verification for archived-family rejection.

## [2026-04-29] TASK-FT011-001 Congress Chat Access And Messages
- Added backend `congress-chat` domain/application contracts for persistent congress chats/messages, active family/member/elder access, leave/elder-status revocation, history reads and actor-scoped `operation_id` idempotent send.
- Added safe `congress.message_sent` outbox draft coverage under the approved `congress.*` EventPayloadSpec and narrowed the FT-011/REQ-016 docs to active family elders per task scope.
- Added congress-chat-owned migration `0009_congress_chat` for `congress_chats` and `congress_chat_messages`; DB verifier now uses a generated SQL file to avoid Windows command-line length limits.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md), [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT011-001` moved to `done` after verification PASS.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT010-001 Red-Fix Restore Elder Target
- Fixed the red-verification semantic gap in `family-governance`: `restore_elder` proposals now require the target to be a `removed` elder row for the same family, so arbitrary non-elders and already-active elders are rejected.
- Added domain/application regression tests and a DB migration trigger guard for persisted `restore_elder` targets.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md) and task/protocol evidence for the semantic-fail resolution.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT010-001 Family Vote Domain
- Added backend `family-governance` domain/application contracts for elder-only family proposals/ballots, vote lifecycle, `4 of 5` normal and elder-removal thresholds, `3 of 5` member-removal threshold, blocked decisions with incomplete council and unanimous remaining-elder restoration.
- Added actor-scoped `operation_id` idempotency and safe `family.vote_*` outbox draft coverage under the approved `family.*` EventPayloadSpec.
- Added family-governance-owned migration `0008_family_governance` for `family_votes` and `family_vote_ballots` persistence.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md), [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT010-001` moved to `done` after verification PASS.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT009-002 Family Invites And Leave Flow
- Added backend `family-foundation` domain/application contracts for elder-only invites, invited-character accept/reject/expiry, `7` day leave request/cancel/complete flow and active elder leave denial.
- Extended safe `family.*` outbox draft coverage for `family.invite_created`, `family.member_joined`, `family.leave_requested` and `family.member_left` using the existing EventPayloadSpec allowlist.
- Extended family migration `0007_family_foundation` with `family_invites` and `leave_cancelled_at` persistence support.
- Red-fix follow-up: active elder leave blocking now ignores removed elder rows; DB persistence enforces one active/leaving membership per character and one pending invite per family/character; reject/expire commands now emit `family.invite_rejected` and `family.invite_expired` under the approved `family.*` EventPayloadSpec.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md), [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT009-002` moved to `done` after verification PASS.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-06
- Refreshed scheduler-only backlog state from wave task cards and PASS/red-verification PASS reports for `TASK-FT004-003`, `TASK-FT005-003`, `TASK-FT008-003` and `TASK-FT009-001`.
- Kept ready queue at `TASK-FT009-002`, `TASK-FT010-001` and `TASK-FT011-001`; no additional planned/blocked tasks met readiness criteria without unresolved blockers.
- Kept auth/session/cookie, admin/moderation, unresolved Telegram Update DTO and realtime auth/topic gates blocked or non-ready.

## [2026-04-29] TASK-FT009-001 Family Creation Domain
- Added backend `family-foundation` domain/application contracts for exactly `5` founder creation, full-mesh friendship validation, name/tag/type validation, founder member/elder assignment and meet-in-one-place verified-location thresholds.
- Added family-owned migration `0007_family_foundation` for `families`, `family_members` and `family_elders`.
- Added unit/integration/EventPayloadSpec tests for location privacy, idempotent `operation_id` create and safe `family.created` outbox payloads.
- Red-fix follow-up: `createFamilyCommand` now rejects non-founder actors; founder confirmation times must be current to `now` and not stale/future even with fresh evidence; `family_elders` migration now enforces same-family active membership at the DB boundary with regression coverage.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md), [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT009-001` moved to `done`; direct downstream family/governance/congress cards moved to `ready` where dependencies are now closed.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-29] TASK-FT008-003 Friendship UI And Admin Removal Hook
- Added local `frontend/src/features/friendship/**` Mini App friendship render model with progress UI, locked/unlocked CTA, injected request/confirm contracts requiring `operation_id`, handshake distance/freshness copy and disabled contract-only admin removal hook.
- Added `tests/e2e/friendship/friendship-ui.test.mjs` for progress UI, handshake command payloads/error copy, no raw coordinate exposure and non-premium/admin removal denial.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md), [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md): `TASK-FT008-003` moved to `done`; `TASK-FT009-001` moved to `ready` after dependencies closed.
- `npm run lint`, `npm run typecheck` and `npm test` passed.
- Red-fix follow-up: admin removal now ignores frontend `backendEnabled` while backend/admin foundation is absent; handshake start now requires a progress-unlock token derived from unlocked UI state; bypass regression tests pass.

## [2026-04-27] Initial setup
- Created Memory Bank skeleton
- Seeded core docs (product, requirements, testing, backlog)

## [2026-04-28] MVP and v2 product framing
- Updated product memory with Synaps MVP core loop, privacy constraints and v2 alignment notes.
- Linked root `Brief.md`, `BriefV2.md`, `Glossary.md`, `EndpointMap.md` and PRD from Memory Bank index.
- Pointed Memory Bank glossary to the canonical MVP glossary and v2 idea glossary.

## [2026-04-28] PRD bootstrap to Memory Bank
- Added `.protocols/PRD-BOOTSTRAP/` plan and decision log.
- Expanded product and requirements from `doc/PRD.md`, `doc/BRIEF.md`, `doc/GLOSSARY.md` and `doc/EndpointMap.md`.
- Created L2 epics EP-001..EP-005 and L3 features FT-001..FT-016.
- Updated testing strategy, invariants, spec index and main Memory Bank navigation.
- Added `doc/ARCHITECTURE.md`, architecture/contracts/states/runbooks routers and the security/platform contract after `mb-review` blockers.
- Added ADR index/decisions, state-machine baseline, guides router, moderation access and secret rotation runbooks, plus retention/session/SSE payload details.

## [2026-04-28] Spec gap hardening
- Added [.memory-bank/spec-backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/spec-backlog.md): prioritized missing-spec backlog before implementation tasks.
- Added [.memory-bank/architecture/slice-boundaries.md](architecture/slice-boundaries.md): slice ownership, dependency order and integration task rules.
- Added API, mutation/idempotency/outbox and data-model contracts under `.memory-bank/contracts/`.
- Added [.memory-bank/testing/feature-gates.md](testing/feature-gates.md): per-feature minimum verification gates.

## [2026-04-28] PRD alignment cleanup
- Restored PRD-specific onboarding geo-denial UX, map viewport ordering and glade chat marker/collapse behavior in feature specs.
- Marked security/privacy defaults as pending confirmation where PRD leaves exact policy open.
- Clarified geo/admin ownership, `realtime-sse` as platform capability, and foundation-only ownership for future character entities.
- Removed over-specific family handshake wording and made Telegram notification subcategories provisional.

## [2026-04-28] Architecture expansion
- Expanded `doc/ARCHITECTURE.md` into practical canonical architecture doc with purpose, slice table, PRD flow traceability, contours, data flows, shared boundaries, backend structure baseline, domain rules, AI-first rules, reliability, constraints and open decisions.
- Synchronized `.memory-bank/architecture/slice-boundaries.md` with the decision that admin geo mutations are owned by `admin-geo-and-roles` while geo-domain invariants stay in `geo-zones-and-spots`.

## [2026-04-28] Autonomous review fix pass
- Created `.protocols/AUTONOMOUS-RUN/` and `.tasks/TASK-AUTONOMOUS/` for `/autonomous` execution tracking.
- Clarified admin geo and status-selection ownership across feature specs, mutation contract and `doc/EndpointMap.md`.
- Added concrete MVP security defaults for display-location redaction, case-bound chat access, Telegram WebView session gate and per-event SSE/outbox payload readiness.
- Restored `doc/GLOSSARY.md` routing artifact and fixed Memory Bank navigation/link compliance items found by review.

## [2026-04-28] PRD to tasks decomposition
- Created `/prd-to-tasks --all` protocol docs and implementation plans for `FT-001` through `FT-016`.
- Replaced the empty task skeleton with autonomous-ready W0-W3 task cards covering MVP feature acceptance criteria.
- Preserved review constraints: admin geo ownership in `admin-geo-and-roles`, geo invariants in `geo-zones-and-spots`, ongoing status in `status-selection`, SSE as platform/integration, and unresolved security/product decisions as prerequisite blockers.

## [2026-04-28] TASK-W0-001 project skeleton
- Added minimal Node.js + TypeScript project skeleton for backend, Mini App frontend and Web Admin frontend source roots.
- Added backend modular monolith slice/platform/db roots aligned with `doc/ARCHITECTURE.md`.
- Added smoke verification for workspace scripts and compiled module imports; `npm run lint`, `npm run typecheck` and `npm test` passed locally.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md): `TASK-W0-001` moved to `done` after worker gates passed.

## [2026-04-28] TASK-W0-002 DB verification halt
- Added database migration foundation and offline DB tests, but real PostgreSQL/PostGIS verification was skipped because `DATABASE_URL` is not configured.
- `/verify TASK-W0-002` marked the task `failed`, created `.memory-bank/bugs/BUG-W0-002-DB-VERIFY.md`, and blocked direct downstream implementation tasks.
- Autonomous run terminal state set to `HALT_FAILURE_BUDGET` because open blockers exceeded the configured budget.

## [2026-04-28] TASK-W0-002 database migration foundation
- Added baseline database migration foundation for platform-owned migration ledger, idempotency operation log and outbox tables.
- Added `DATABASE_URL` parsing/redaction rules and deterministic offline DB tests for migration ordering, up/down SQL, PostGIS check SQL and transaction rollback behavior.
- Added `npm run db:verify` to run migration up/down plus PostGIS availability against a configured PostgreSQL/PostGIS database; local run was skipped because `DATABASE_URL` was not set.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md): `TASK-W0-002` moved from `ready` to `in_progress`; final status is left for `/verify` due the real DB verification gap.

## [2026-04-28] TASK-W0-002 verification
- `/verify TASK-W0-002` returned FAIL because required evidence for migrations running on an empty PostgreSQL/PostGIS database is missing.
- Created [.memory-bank/bugs/BUG-W0-002-DB-VERIFY.md](bugs/BUG-W0-002-DB-VERIFY.md).
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md): `TASK-W0-002` moved to `failed`; direct downstream planned tasks depending on it moved to `blocked`.

## [2026-04-28] Codebase baseline mapping
- Ran `/map-codebase` after autonomous preflight found implementation code despite stale status text.
- Added [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): as-is baseline for backend, frontend, admin frontend, data and tests.
- Added `.tasks/TASK-MB-MAP/` zonal reports and fan-in synthesis.
- Updated autonomous status to record detected implementation code and route future PRD delta work through the baseline.

## [2026-04-28] Autonomous continuation halt confirmation
- Re-ran `npm run db:verify` for `TASK-W0-002`; build passed, but real PostgreSQL/PostGIS verification failed at local `psql` authentication.
- Updated autonomous protocol and `BUG-W0-002-DB-VERIFY` to reflect the current blocker as unavailable valid local DB verification credentials, not merely a missing `DATABASE_URL`.
- Preserved terminal state `HALT_FAILURE_BUDGET` because downstream blockers still exceed the configured autonomy policy budget.

## [2026-04-28] TASK-W0-002 DB verification recovery
- Corrected local DB verification to use project user `synaps_dev` instead of `postgres`.
- Adjusted baseline down migration to avoid dropping database-level `postgis`/`pgcrypto` extensions owned outside the app role.
- `npm run db:verify` passed against the configured PostgreSQL/PostGIS database; `TASK-W0-002` moved to `done` and `BUG-W0-002-DB-VERIFY` closed.

## [2026-04-28] TASK-W0-003 testing harness
- Added Node-based unit, integration and e2e harness gates without new dependencies.
- Added `test:harness`, `test:unit`, `test:integration` and `test:e2e` npm scripts and wired them into `npm test`.
- Updated [.memory-bank/testing/index.md](testing/index.md): current harness baseline now documents the layer gates.
- `npm run lint`, `npm run typecheck` and `npm test` passed; `TASK-W0-003` moved to `done`.

## [2026-04-28] TASK-W0-004 Telegram WebView session ADR
- Added [.memory-bank/adrs/ADR-004-telegram-webview-session.md](adrs/ADR-004-telegram-webview-session.md): cookie-first HTTP-only `Secure` session transport for Telegram Mini App MVP.
- Updated [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md) and [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md) to block `localStorage` token storage and require a replacement ADR if cookies prove impossible.
- Updated FT-001 decision log and task protocols for the W0 session decision gate.

## [2026-04-28] TASK-W0-005 Map Provider ADR
- Added [.memory-bank/adrs/ADR-005-map-provider.md](adrs/ADR-005-map-provider.md): MapLibre uses a project-owned style URL, configurable MapTiler-compatible provider input and rendering-only fallback behavior.
- Updated ADR index, FT-002 decision log, FT-002 verification pointer and [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md) to keep provider details out of geo/domain rules.
- `npm run lint`, `npm run typecheck` and `npm test` passed; `TASK-W0-005` moved to `done`.

## [2026-04-28] TASK-W0-006 admin chat access spec
- Updated [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md): broad staff chat browsing remains blocked; only case-bound report context, compliance/export case scope or break-glass access may proceed with audit, retention and redaction controls.
- Expanded [.memory-bank/runbooks/moderation-case-access.md](runbooks/moderation-case-access.md): grant types, TTLs, scope minimization, redaction, audit procedure, break-glass review and `/admin/chat-search` decision.
- Reframed the P1 admin chat search gap in [.memory-bank/spec-backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/spec-backlog.md) and synchronized [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md) with the MVP privacy default.

## [2026-04-28] TASK-W0-007 Telegram notification matrix spec
- Updated [.memory-bank/features/FT-015-telegram-notifications.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/features/FT-015-telegram-notifications.md) and [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md) with the MVP notification matrix: `service_moderation` and explicit `critical_social` rows only.
- Synchronized [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md) and [doc/EndpointMap.md](../doc/EndpointMap.md) so the exact Telegram notification list is no longer open for MVP.
- Reframed the P1 Telegram notification gap in [.memory-bank/spec-backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/spec-backlog.md); unknown notification categories/triggers must not send Telegram notifications.

## [2026-04-28] TASK-W0-008 event payload allowlists and topic auth spec
- Expanded [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md) with initial `EventPayloadSpec` groups, global forbidden fields, topic authorization rules and a contract checklist for event-producing tasks.
- Updated [.memory-bank/contracts/mutation-contract.md](contracts/mutation-contract.md) and [.memory-bank/testing/feature-gates.md](testing/feature-gates.md) so event-producing tasks must name an approved `EventPayloadSpec` and test allowed fields, forbidden fields and authorized delivery before execution.
- Reframed the P1 per-event SSE/outbox gap in [.memory-bank/spec-backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/spec-backlog.md); exact serializer JSON schemas remain implementation-level detail, while privacy-critical allowlists are now defined for MVP task readiness.

## [2026-04-28] TASK-W0-009 family meet-in-one-place spec
- Updated [.memory-bank/features/FT-009-family-foundation.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/features/FT-009-family-foundation.md): family creation now has concrete MVP thresholds for founder distance, freshness, accuracy and synchronization.
- Updated [.protocols/FT-009/decision-log.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.protocols/FT-009/decision-log.md): closed the meet-in-one-place blocker and locked creation authorization to backend `verified_location`, never `display_location`.
- Reframed the P1 family location threshold gap in [.memory-bank/spec-backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/spec-backlog.md); implementation can proceed against the documented backend-only verified-location rule after verification gates pass.

## [2026-04-28] TASK-MB-REVIEW-FIX-W0 P1 review fix pass
- Split [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md): queue entrypoint into wave-scoped task-card files and added [.memory-bank/tasks/plans/index.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/plans/index.md): implementation plan router to satisfy MBB navigation/size rules.
- Corrected scheduler safety: `TASK-FT012-001`, `TASK-FT013-001` and `TASK-FT016-001` are blocked behind auth/session/account foundation; `TASK-FT015-001` is ready; `TASK-FT001-001` now depends on explicit `TASK-W0-010` cookie round-trip evidence.
- Updated [doc/EndpointMap.md](../doc/EndpointMap.md): sensitive whisper/congress endpoints are participant/member-only and staff chat access is case/grant-scoped instead of broad `/admin/chat-search?q=...`.
- Synchronized FT-005, FT-012 and FT-013 verification targets with the case/grant-scoped admin chat access shape.

## [2026-04-28] TASK-FT001-002 Account Character Onboarding Domain
- Added backend `account-and-character-onboarding` domain/application contracts for Account/Character split, nickname safety, gender lock/admin-only `bot`, avatar fallback, required geo consent/starting status and initial `wanderer/provisional` skill state.
- Added onboarding-owned DB migration `0002_account_character_onboarding` for `accounts`, `characters` and `character_skill_states`.
- Added unit/integration tests for onboarding domain/application rules and migration smoke coverage; `npm run lint`, `npm run typecheck` and `npm test` passed. `db:verify` was skipped because `DATABASE_URL` is not set.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT001-002` moved to `done`.

## [2026-04-28] TASK-FT001-002 red verification fix
- Resolved red-verification semantic-fail for TASK-FT001-002 by adding application-level in-memory idempotency replay/mismatch semantics, expanding onboarding create-intent fingerprint coverage and allowing safe Telegram username underscores in nickname fallback.
- Added replay, mismatch, hash coverage, underscore fallback and unsafe nickname shape tests; `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-28] TASK-FT002-001 Location Decision And Settings Domain
- Added local `map-presence` domain/application contracts for location freshness, accuracy, impossible speed, suspicious/stale/denied states, display vs verified semantics and exact-action authorization.
- Added character presence settings defaults and validation for active intervals `3/5/10/15 sec`, background target `300 sec` and offline marker visibility `5-60 min`.
- Updated [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md) with the new map-presence domain/application baseline.
- Added deterministic unit/integration tests for location decisions and settings; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT002-001` moved to `done`.

## [2026-04-28] TASK-FT002-001 red verification fix
- Resolved red-verification semantic-fail by removing durable default location thresholds, requiring explicit `LocationDecisionPolicy` from callers/tests and documenting concrete policy wiring as a later spec/implementation concern.
- Removed unspecified sticky suspicious behavior, preserved previous display for stale reports instead of publishing stale coordinates, and expanded tests for clean recovery, stale display preservation, suspicious display update and exact-action authorization; `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-28] TASK-FT003-001 Status Topics And Presets
- Added local `status-selection` domain/application/presentation helpers for MVP status topics, active preset DTOs and inactive preset rejection without implementing current status mutation.
- Added status-selection-owned DB migration `0003_status_selection` and MVP topic/preset seed SQL export.
- Updated [.memory-bank/features/FT-003-status-selection.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/features/FT-003-status-selection.md) with the MVP seed contract and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md) with the new implementation baseline.
- Added unit/integration tests for topic vocabulary, active-only response, seed SQL and inactive preset rejection; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT003-001` moved to `done`.

## [2026-04-28] TASK-FT004-001 GeoZone Domain And Validation
- Added local `geo-zones-and-spots` domain validation contracts for District polygon/multipolygon geometry, Spot circle geometry, short codes, type/state rules and active/disabled invariants.
- Added geo-zones-and-spots-owned DB migration `0004_geo_zones_and_spots` for `cities`, `geo_zones`, `districts` and `spots` with PostGIS-aware constraints and indexes.
- Added unit/integration/migration tests for the validation contract and schema; `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT004-001` moved to `done`.

## [2026-04-28] TASK-FT004-001 red verification fix
- Resolved red-verification semantic-fail by adding structural district ring checks for minimum distinct points, non-zero area and obvious self-intersection while documenting PostgreSQL/PostGIS `ST_IsValid` as the final persistence authority for geometry validity.
- Strengthened `0004_geo_zones_and_spots` subtype integrity with composite `(geo_zone_id, zone_kind)` foreign keys so `districts` can reference only `geo_zones.zone_kind = 'district'` and `spots` only `zone_kind = 'spot'`.
- Added closed self-intersecting polygon coverage and PostgreSQL subtype mismatch smoke verification; `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## [2026-04-28] TASK-FT015-001 Telegram Webhook Foundation
- Added `telegram-notifications` presentation contract for `POST /api/v1/telegram/webhook` with Telegram webhook secret validation, generic public-safe error envelopes and safe parse/ack behavior.
- Added platform config parsing for `TELEGRAM_WEBHOOK_SECRET` without hard-coded defaults or secret logging.
- Added deterministic integration tests for valid ack, invalid/missing secret rejection, malformed update rejection and secret/payload non-leakage; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md): `TASK-FT015-001` moved to `done`.

## [2026-04-28] TASK-AUTONOMOUS-SCHEDULER-REFRESH
- Refreshed scheduler-only backlog state from wave task cards and recent PASS/red-verification reports for `TASK-FT001-002`, `TASK-FT002-001`, `TASK-FT003-001`, `TASK-FT004-001` and `TASK-FT015-001`.
- Promoted `TASK-FT002-002`, `TASK-FT002-004`, `TASK-FT003-002`, `TASK-FT004-002`, `TASK-FT005-001`, `TASK-FT006-001`, `TASK-FT007-001` and `TASK-FT014-001` to `ready` because all dependencies are `done` and no explicit unresolved blocker line or security/spec gate applies.
- Kept auth/session/cookie-dependent cards and `TASK-FT015-002` blocked pending explicit unresolved gates.

## [2026-04-28] TASK-FT002-002 Viewport Character Query
- Added a pure `map-presence` viewport character query contract for `/api/v1/map/characters` that requires an explicit authorized viewer context instead of implementing auth/session wiring.
- Implemented backend-authoritative filtering and ordering with max `30` markers, explicit invisibility/block hooks, safe beam/status preview DTOs, redacted `display_location` and no `verified_location` payload exposure.
- Added integration tests for route auth contract, limit, ordering, invisibility/block hooks, EndpointMap query parsing and location privacy; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT002-002` moved to `done`.

## [2026-04-28] TASK-FT002-004 Map Presence Realtime Readiness
- Added platform outbox contract helpers for event payload allowlists, forbidden-field scanning and topic-key validation without implementing a worker or SSE transport.
- Added `map-presence` application readiness for `map.marker_updated` outbox drafts built only from already-decided safe marker DTOs, with `map:viewport:{subscription_id}` topic authorization contract helpers.
- Added integration contract tests for allowed fields, raw `verified_location`/location input rejection, authorized viewport topic delivery and unauthorized denial; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT002-004` moved to `done`.

## [2026-04-28] TASK-FT002-004 red verification fix
- Resolved red-verification semantic-fail by applying global outbox/SSE/notification forbidden field names and field-name patterns recursively across nested payload objects and arrays before serialization.
- Added regression tests for nested `status_preview.initData` and nested token-like data rejection while preserving legitimate nested safe map marker DTO fields.
- Updated EventPayloadSpec contract wording in [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md) and [.memory-bank/contracts/mutation-contract.md](contracts/mutation-contract.md); `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-28] TASK-FT003-002 Current Status Mutation
- Added pure `status-selection` current-status mutation contracts for `POST /api/v1/characters/me/status` with explicit authorized actor and custom eligibility input because auth/session, friendship and family repositories are not present.
- Enforced active topic/preset selection, `CUSTOM_STATUS_LOCKED` for custom statuses without active family membership or at least `7` friends, and operation-id idempotency replay/mismatch semantics.
- Added safe `character.status_updated` outbox draft contract under the `character.*` EventPayloadSpec with no account, family/friend eligibility or sensitive location fields.
- Added unit/integration/event-contract tests; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT003-002` moved to `done`.

## [2026-04-28] TASK-FT003-002 red verification fix
- Resolved red-verification semantic-fail by changing status mutation idempotency fingerprinting to hash only the stable client status command payload, excluding mutable family/friend eligibility context.
- Stored and replayed terminal locked custom-status outcomes as well as successful outcomes for the same actor, `operation_id` and payload when eligibility changes between retries.
- Added regression tests for prior locked retry, prior success retry and divergent payload mismatch; `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-28] TASK-FT004-002 User Spot Queries
- Added pure `geo-zones-and-spots` user spot query contracts for `/api/v1/geo/spots` and `/api/v1/geo/spots/{spot_id}` with explicit authorized viewer context because auth/session wiring is absent.
- Enforced normal-user visibility for active `social` and `trash` spots only; disabled and non-MVP spot types stay hidden.
- Implemented distance-dependent spot details: far responses expose only name/description while nearby responses expose MVP options based on backend `verifiedLocation`, never `display_location`.
- Added integration tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT004-002` to `done`.

## [2026-04-28] TASK-FT004-002 red verification fix
- Resolved red-verification semantic-fail by accounting for circular spot geometry/radius in nearby detail eligibility and requiring explicit clean exact-action location evidence before exposing nearby MVP options.
- Added regression tests for inside large-radius spots, near-boundary spots, far-outside spots, display-only denial, stale evidence denial and suspicious evidence denial; `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-28] TASK-FT005-001 Glade Visibility And Participants
- Added pure `glade-chat` domain/application contracts for computed `50 m` visibility around active participant exact-location evidence and participant retained read access after leaving.
- Implemented leader/guard/member assignment with the initiator as leader and first `5` followers as guards.
- Enforced exact glade eligibility from clean exact-action `verified` or `explicit` evidence only; `display` or incomplete evidence cannot authorize nonparticipant reads.
- Added unit/integration tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT005-001` to `done`.

## [2026-04-28] TASK-FT006-001 Whisper Domain Rules
- Added pure `whisper-chat` domain/application contracts for two-participant whispers, clean exact-action glade proximity, one-active-whisper enforcement and public glade chat exclusion.
- Added participant-only whisper content access boundary without implementing messaging, UI, persistence endpoints or moderator case access.
- Reused the existing glade exact-action evidence contract so `display` or non-clean evidence cannot authorize whisper creation.
- Added unit/integration tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT006-001` to `done`.

## [2026-04-28] TASK-FT007-001 District Chat Domain
- Added local `district-chat` domain/infrastructure contracts for persistent district chat creation tied only to active district GeoZones, missing-chat detection and idempotent in-memory ensure behavior.
- Added `district-chat` / `geo-zones-and-spots` boundary DB migration `0005_district_chat` for `district_chats`, active district backfill and triggers that create chats for newly active districts while preventing spot ownership.
- Added unit/integration/migration/DB verification coverage; `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed. Updated backlog router/status counts and moved `TASK-FT007-001` to `done`.
- Red verification fix: `0005_district_chat` now declares `geo-zones-and-spots` co-ownership for its geo-owned `districts` constraint, and `district_chats` has a DB trigger guard that rejects direct insert/retargeting for disabled or non-active district GeoZones while preserving existing history after later disable.

## [2026-04-28] TASK-FT014-001 Mini-Game Foundation Models
- Added local `local-minigame-foundation` domain model constructors/validators for definitions, rooms, participants and sessions without lifecycle commands, UI, auth/session or external services.
- Added local-minigame-foundation-owned DB migration `0006_local_minigame_foundation` for `mini_game_definitions`, `mini_game_rooms`, `mini_game_participants` and `mini_game_sessions` with explicit character/spot references only.
- Added unit/integration/migration tests proving foundation entities exist and do not expose gameplay/reward/resource/inventory/dataset fields; `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md): `TASK-FT014-001` moved to `done`.
- Red verification fix: factory functions now construct explicit allowlisted model objects without spreading arbitrary runtime input, and adversarial tests prove forbidden `reward`, `dataset`, `score`, `inventory` and gameplay state fields are excluded; `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-28] TASK-AUTONOMOUS-SCHEDULER-REFRESH-02
- Refreshed scheduler-only backlog state from wave task cards and recent PASS/red-verification PASS reports for `TASK-FT002-002`, `TASK-FT002-004`, `TASK-FT003-002`, `TASK-FT004-002`, `TASK-FT005-001`, `TASK-FT006-001`, `TASK-FT007-001` and `TASK-FT014-001`.
- Promoted `TASK-FT002-003`, `TASK-FT003-003`, `TASK-FT005-002`, `TASK-FT006-002`, `TASK-FT007-002` and `TASK-FT014-002` to `ready` because all dependencies are `done` and no explicit unresolved blocker line or security/spec gate applies.
- Kept auth/session/cookie-dependent runtime cards, moderation/admin/family/realtime downstream cards and `TASK-FT015-002` blocked or non-ready pending explicit unresolved gates.

## [2026-04-28] TASK-FT005-002 Glade Messaging And Lifecycle
- Added pure `glade-chat` domain/application contracts for first-message sender join/activation, `4096` text limit, `5 minute` media TTL, inactive close prompt after `5 minutes`, close after `1 minute` without response and per-player pin limit `5`.
- Added idempotent `sendGladeMessage` draft command keyed by actor, operation type and `operation_id`, with mismatch detection for divergent payloads.
- Added safe `glade_chat.*` outbox draft helpers and contract tests for message, lifecycle and pin events without UI, admin search, persistence repositories or realtime transport.
- Added unit/integration/event-contract tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT005-002` to `done`.
- Red verification fix: normal `glade:{chat_id}` topic authorization no longer accepts staff case grants; staff delivery now requires a distinct case/grant-scoped admin topic with role, scope and expiry evidence, and contract tests cover denial on the normal topic plus the separate case-topic shape.

## [2026-04-28] TASK-FT007-002 District Write Access
- Added `district-chat` application/presentation contracts for verified-location district write access, polygon/multipolygon containment, stale/suspicious/display-only denial, boundary accuracy handling and leaving-district write revocation.
- Added idempotent district message send keyed by actor, operation type and `operation_id`, with mismatch detection for divergent payloads.
- Added safe `district_chat.message_sent` outbox draft helpers and contract tests without UI, persistence repository wiring or realtime transport.
- Added integration/event-contract tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT007-002` to `done`.

## [2026-04-28] TASK-AUTONOMOUS-SCHEDULER-REFRESH-03
- Refreshed scheduler-only backlog state from wave task cards and recent PASS/red-verification PASS reports for `TASK-FT005-002` and `TASK-FT007-002`.
- Moved `TASK-FT007-002` to `done` and promoted `TASK-FT007-003` plus `TASK-FT008-001` to `ready` because dependencies are done and no explicit unresolved blocker/security/spec gate applies.
- Kept auth/session/cookie, admin/moderation, Telegram dispatch and realtime gates blocked or non-ready where explicit dependencies remain unresolved.

## [2026-04-28] TASK-FT008-001 Friendship Progress
- Added pure `friendship` domain/application contracts for same-public-glade friendship progress from explicit `glade-chat` progress inputs, requiring `10` unique messages per involved character in one public glade chat before the friend button progress state unlocks.
- Excluded private whisper, district and congress inputs from friendship progress and kept handshake confirmation, persistence, endpoints, UI/admin removal and auth/session wiring out of scope.
- Added unit/integration tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT008-001` to `done`.
- Red verification fix: `gladeMessageToFriendshipProgressInput()` now requires explicit public-glade evidence and returns non-counting `null` for private/non-public glade messages; regression tests cover public counts and private/non-public ignored behavior. `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-29] TASK-FT014-002 Mini-Game Room Lifecycle
- Added `local-minigame-foundation` domain/application lifecycle for create, join, start, leave and cancel room flows without UI, gameplay, rewards, resource economy, inventory, datasets or external services.
- Enforced clean exact-action `verifiedLocation` eligibility and social spot requirements; `display_location` remains rejected as eligibility evidence.
- Added actor-scoped operation-id idempotency replay/mismatch handling and safe `mini_game.*` outbox draft payloads, including `mini_game.participant_left` in the EventPayloadSpec row.
- Added integration tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT014-002` to `done`.
- Red verification fix: lifecycle commands now expose one atomic repository commit payload for state upserts, outbox draft and idempotency record, with regression tests proving no separate persistence steps and safe replay/mismatch behavior.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-04
- Refreshed scheduler-only backlog state from wave task cards and recent PASS/red-verification PASS reports for `TASK-FT008-001`, `TASK-FT014-002`, `TASK-FT005-002` and `TASK-FT007-002`.
- Promoted `TASK-FT008-002` and `TASK-FT014-003` to `ready` because all dependencies are `done` and no explicit blocker/security/spec gate applies.
- Kept auth/session/cookie, admin/moderation, unresolved Telegram Update DTO, family/friendship downstream and realtime gates blocked or non-ready where explicit dependencies remain unresolved.

## [2026-04-29] TASK-FT008-002 Friendship Handshake Confirmation
- Added pure `friendship` domain/application handshake confirmation with `5 m` distance, `10 sec` exact-action evidence freshness, `5 sec` counterpart window and `10 sec` request expiry.
- Added actor-scoped `operation_id` idempotent confirm replay/mismatch handling and safe `friendship.requested` / `friendship.established` outbox drafts under the approved `friendship.*` EventPayloadSpec.
- Kept UI, admin removal, persistence endpoints and auth/session wiring out of scope; `display_location` and non-clean evidence cannot authorize friendship establishment.
- Added unit/integration/event-contract tests; `npm run lint`, `npm run typecheck` and `npm test` passed. Updated backlog router/status counts and moved `TASK-FT008-002` to `done`.
- Red verification fix: confirm idempotency fingerprint now excludes mutable `existingRequest` state; regression tests cover same-payload retry after request creation and divergent payload mismatch.

## [2026-04-29] TASK-FT002-003 MapLibre Map UI
- Added frontend `map-presence` Mini App map UI contracts with beam markers, status previews, max `30` marker projection, mobile viewport metadata, lightweight CSS and map-unavailable fallback.
- Added thin frontend platform map boundary for project-owned MapLibre style URL validation and optional MapLibre renderer initialization without new dependencies or provider secret wiring.
- Added e2e map smoke tests for map-first screen, beams not avatars, mobile viewport, fallback behavior and no raw `verified_location` exposure; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md) and [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md): `TASK-FT002-003` moved to `done`.
- Red verification fix: removed frontend marker truncation/order ownership, added non-blocking overflow diagnostics for more than `30` backend-provided markers, and updated e2e coverage; `npm run lint`, `npm run typecheck` and `npm test` passed.

## [2026-04-29] TASK-FT003-003 Status Picker UI
- Added frontend `status-selection` Mini App status picker contracts with active topic/preset view model, injected current-status mutation client boundary and safe mock data for absent auth/session wiring.
- Added visible locked custom-status gate with unlock explanation and mobile safe-area CSS using low-cost static TypeScript/HTML/CSS only.
- Added e2e status smoke tests for preset selection payloads, locked custom status and mobile viewport safety; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT003-003` moved to `done`.

## [2026-04-29] TASK-FT007-003 District Chat UI
- Added frontend `district-chat` Mini App UI contracts with current district/write state, persistent message display, injected current/messages/send client boundary and safe mock data for absent auth/session wiring.
- Added mobile safe-area composer, disabled stale/outside/accuracy/denied write states and CSS-only send-denied animation/text feedback without direct geolocation/browser APIs.
- Added e2e district chat smoke tests for message display, composer payload contract, send-denied model and denied write states; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT007-003` moved to `done`.

## [2026-04-29] TASK-FT014-003 Mini-Game UI Trust Warnings
- Added frontend `mini-games` Mini App room UI contracts with definitions, room/participant view models, restricted trust warnings for self/opponents and mobile safe-area CSS.
- Added injected create/join/start/leave/cancel client command contracts without gameplay, rewards, external services, auth/session wiring, backend changes or direct browser geolocation access.
- Added e2e mini-game UI smoke tests for warnings, participation remaining enabled and lifecycle action payload contracts; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w3.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w3.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT014-003` moved to `done`.

## [2026-04-29] TASK-AUTONOMOUS-SCHEDULER-REFRESH-05
- Refreshed scheduler-only backlog state from wave task cards and PASS/red-verification PASS reports for `TASK-FT002-003`, `TASK-FT003-003`, `TASK-FT007-003` and `TASK-FT014-003`.
- Promoted `TASK-FT004-003`, `TASK-FT005-003` and `TASK-FT008-003` to `ready` because dependencies are `done` and no explicit blocker/security/spec gate applies.
- Kept auth/session/cookie, admin/moderation, unresolved Telegram Update DTO and realtime auth/topic gates blocked or non-ready where explicit dependencies remain unresolved.

## [2026-04-29] TASK-FT004-003 Spot Map UI
- Added frontend `geo-zones-and-spots` Mini App spot map UI contracts with safe active MVP `social`/`trash` spot projection and non-MVP kind filtering.
- Integrated spots into the existing map screen with mobile-safe spot markers/list and far/near detail rendering driven only by injected `SpotDetailsResponse` contract.
- Preserved privacy boundaries: no backend changes, no admin geo UI, no direct geolocation APIs, no map provider secrets, and raw `display_location`/`verified_location` fields are ignored by spot UI state/HTML.
- Added e2e geo-spots tests for social/trash visibility, trash text, far redaction, nearby injected MVP options and privacy filtering; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w1.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w1.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT004-003` moved to `done`.

## [2026-04-29] TASK-FT005-003 Glade Chat UI
- Added frontend `glade-chat` Mini App UI contracts with visible glade list/detail, translucent collapsible sheet, marker reopen state and injected visible/details/messages/create/send/pin/close-prompt client boundaries.
- Added first-message join/activation copy, `4096` client guard, media TTL copy without raw media URL rendering, pin limit feedback and close prompt state handling.
- Preserved scope boundaries: no backend changes, admin search, auth/session, realtime transport, direct geolocation or media upload backend.
- Added e2e glade chat tests for list/detail, first message payloads, activation copy, collapse/reopen marker, media privacy, pin limit, close prompt and mobile safe-area composer; `npm run lint`, `npm run typecheck` and `npm test` passed.
- Updated [.memory-bank/tasks/backlog.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog.md), [.memory-bank/tasks/backlog-w2.md](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.memory-bank/tasks/backlog-w2.md) and [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): `TASK-FT005-003` moved to `done`.

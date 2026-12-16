# Review 04: Data Persistence

Дата: 2026-04-29

Scope: DB migrations, seeds, repositories, durability, in-memory state, idempotency stores, constraints, `db:verify` realism.

## Findings

### CRITICAL: Idempotency is optional/in-memory for important mutations

Refs:
- `backend/src/slices/glade-chat/application/glade-message-command.ts:41`, `backend/src/slices/glade-chat/application/glade-message-command.ts:83-90`, `backend/src/slices/glade-chat/application/glade-message-command.ts:130-141`
- `backend/src/slices/district-chat/application/district-message-command.ts:38`, `backend/src/slices/district-chat/application/district-message-command.ts:99-107`, `backend/src/slices/district-chat/application/district-message-command.ts:142-172`
- `backend/src/slices/congress-chat/application/congress-message-command.ts:36`, `backend/src/slices/congress-chat/application/congress-message-command.ts:84-92`, `backend/src/slices/congress-chat/application/congress-message-command.ts:129-155`
- `backend/src/slices/family-foundation/application/create-family-command.ts:18`, `backend/src/slices/family-foundation/application/create-family-command.ts:63-70`, `backend/src/slices/family-foundation/application/create-family-command.ts:98-110`
- `backend/src/slices/moderation-and-safety/application/moderation-commands.ts:390-421`
- `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:374-381`, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:490-511`

Problem: commands accept optional idempotency stores. If the caller does not pass a store, replay protection is disabled. When a store is passed, most implementations are `Map`-based and lost on process restart. This violates `operation_id` durability and same-transaction idempotency requirements.

Impact: duplicated messages, duplicate family/admin/moderation mutations, unstable replay after restart, and mismatch between tests and production behavior.

### CRITICAL: Outbox has DB table but runtime publisher uses in-memory store

Refs:
- `backend/src/db/migrations/0001_platform_baseline.ts:27-37`
- `backend/src/platform/outbox/outbox-event-store.ts:26-54`
- `backend/src/platform/realtime-sse/index.ts:193-210`, `backend/src/platform/realtime-sse/index.ts:236-274`

Problem: durable `outbox_events` table exists, but the runtime store used by realtime is `createInMemoryOutboxEventStore`. There is no DB-backed outbox repository and no transaction boundary that commits domain state plus outbox row together.

Impact: events are lost on restart and important mutations can commit without durable events or publish events without durable state. This blocks production-grade realtime/notification delivery.

### HIGH: Migration runner does not use `schema_migrations` to skip applied migrations

Refs:
- `backend/src/db/migrator.ts:32-43`, `backend/src/db/migrator.ts:52-60`
- `backend/src/db/migrations/0005_district_chat.ts:8`, `backend/src/db/migrations/0005_district_chat.ts:36-39`, `backend/src/db/migrations/0007_family_foundation.ts:86-132`

Problem: `runMigrations` always runs every migration in sorted order. It writes to `schema_migrations`, but never reads the ledger before applying. Several statements are not rerunnable (`ALTER TABLE ... ADD CONSTRAINT`, `CREATE TRIGGER`).

Impact: second deploy against an already migrated DB can fail. `CREATE TABLE IF NOT EXISTS` also can hide schema drift while later non-idempotent statements fail.

### HIGH: `db:verify` is not realistic enough for production migration safety

Refs:
- `package.json:8`
- `tests/db/verify-db.mjs:21-32`, `tests/db/verify-db.mjs:34-37`, `tests/db/verify-db.mjs:211-217`
- `tests/db/migrations.test.mjs:37-153`, `tests/db/migrations.test.mjs:229-248`

Problem: `db:verify` exits successfully when `DATABASE_URL` or `psql` is missing. It executes `migrationSqlPlan("up")` directly, not the real `runMigrations` ledger path. It does not create an isolated schema/database and uses fixed seed/test values, so results depend on the current database contents. Unit migration tests mostly regex-check SQL text.

Impact: CI can report green without real DB verification. Real deployment issues in ledger use, reruns, dirty DB state, and partial existing schemas may remain undetected.

### HIGH: No durable audit table despite many audit-producing flows

Refs:
- `backend/src/db/migrations/0001_platform_baseline.ts:15-37`
- `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:86`
- `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:186`
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:83-94`, `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:143-150`

Problem: migrations create `operation_log` and `outbox_events`, but no `audit_events` table. Admin/moderation/chat-search flows return audit drafts and rely on injected commit callbacks, but there is no durable schema/repository shown for audit persistence.

Impact: security-critical admin/moderator actions can be handled without durable audit evidence. This conflicts with the security/platform contract and is a production blocker for moderation/admin features.

### HIGH: Production session state is in memory only

Refs:
- `backend/src/platform/auth/session-store.ts:18-22`, `backend/src/platform/auth/session-store.ts:27-51`
- `backend/src/platform/realtime-sse/index.ts:126-135`, `backend/src/platform/realtime-sse/index.ts:308-318`

Problem: auth sessions use `createInMemoryAuthSessionStore`. There is no migrated session table or durable session repository, while SSE and auth flows depend on session lookup/revocation.

Impact: all users are logged out on process restart; revocation is not reliable across instances. This blocks multi-instance or production deployment with HTTP-only cookie sessions.

### HIGH: Telegram webhook deduplication is in memory only

Refs:
- `backend/src/slices/telegram-notifications/presentation/webhook.ts:49`, `backend/src/slices/telegram-notifications/presentation/webhook.ts:61-65`, `backend/src/slices/telegram-notifications/presentation/webhook.ts:94-106`

Problem: Telegram update dedupe keeps only `highestProcessedUpdateId` in process memory.

Impact: after restart or across multiple instances, old updates can dispatch again. This violates the Telegram webhook deduplication requirement and can duplicate notifications/actions.

### HIGH: Persistent chat/data tables are missing for implemented contracts

Refs:
- `backend/src/db/migrations/0005_district_chat.ts:9-17`
- `backend/src/db/migrations/0009_congress_chat.ts:14-24`
- `backend/src/slices/glade-chat/application/glade-message-command.ts:97-131`
- `backend/src/slices/district-chat/application/district-message-command.ts:111-143`
- `.memory-bank/contracts/data-model-contract.md:26-28`, `.memory-bank/contracts/data-model-contract.md:32`

Problem: congress messages have a table, but district chat migration creates only `district_chats`, not `district_chat_messages`. Glade and whisper chat message persistence tables are absent. Yet commands produce message records/outbox drafts and specs require persistent histories for district/congress and retained chat content.

Impact: district/glade/whisper chat state cannot survive process restart and admin search/retention cannot be backed by real DB data for those chat types.

### HIGH: Cascading deletes can erase durable social/chat history

Refs:
- `backend/src/db/migrations/0002_account_character_onboarding.ts:16`, `backend/src/db/migrations/0002_account_character_onboarding.ts:30`
- `backend/src/db/migrations/0007_family_foundation.ts:21`, `backend/src/db/migrations/0007_family_foundation.ts:36`, `backend/src/db/migrations/0007_family_foundation.ts:48`
- `backend/src/db/migrations/0008_family_governance.ts:10`, `backend/src/db/migrations/0008_family_governance.ts:28-29`
- `backend/src/db/migrations/0009_congress_chat.ts:10`, `backend/src/db/migrations/0009_congress_chat.ts:16-17`

Problem: account deletion cascades to character and skill state. Family deletion cascades to members, elders, invites, votes, congress chats and congress messages.

Impact: a physical delete can erase audit-relevant social graph and chat history. Product specs prefer lifecycle states, retention and auditability, not broad destructive cascades.

### MEDIUM: `operation_log` schema is weaker than the idempotency contract

Refs:
- `backend/src/db/migrations/0001_platform_baseline.ts:15-26`
- `.memory-bank/contracts/mutation-contract.md:13-19`

Problem: `operation_log` has no `CHECK` for terminal statuses, no stored response body/reference structure beyond free-text `result_ref`, no expiry/cleanup marker, and uses generic `actor_id text` without actor type separation.

Impact: even if DB-backed idempotency is added later, the current schema is under-specified for safe replay/mismatch handling and retention enforcement.

### MEDIUM: `outbox_events` schema misses operational fields and constraints

Refs:
- `backend/src/db/migrations/0001_platform_baseline.ts:27-37`
- `backend/src/platform/outbox/outbox-event-store.ts:3-18`
- `.memory-bank/contracts/security-and-platform.md:99-120`

Problem: table has no status `CHECK`, no `failure_reason`, no retry/attempt count, no `updated_at`, no constraint tying `published_at` to published status, and no retention support. Runtime store has `failureReason`, but schema does not.

Impact: failed outbox handling and retention are hard to operate and test against the real DB schema.

### MEDIUM: Status seed is not replay-stable and is not covered by real `db:verify`

Refs:
- `backend/src/slices/status-selection/infrastructure/status-topic-seed.ts:3-18`
- `tests/db/verify-db.mjs:34-37`
- `tests/integration/status-selection-application.test.mjs:31-41`

Problem: status topic/preset seed updates `updated_at = now()` on every replay. `db:verify` runs the family seed, but not the status seed; status seed tests only inspect SQL text.

Impact: seed replay causes unnecessary churn and real DB breakage in status seed SQL would not be caught by `db:verify`.

### MEDIUM: In-memory read repositories can mask missing DB query/index behavior

Refs:
- `backend/src/slices/map-presence/infrastructure/map-character-read-repository.ts:7-14`
- `backend/src/slices/geo-zones-and-spots/infrastructure/user-spots-read-repository.ts:3-11`
- `backend/src/slices/admin-geo-and-roles/application/admin-geo-locations.ts:109-119`
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:154-160`

Problem: several infrastructure repositories are in-memory adapters. Some ignore query geometry (`_query`, `_bbox`) and return all records.

Impact: tests can pass without verifying PostGIS filters, indexes, pagination/limits, retention filters at DB level, or production query performance.

## Summary

Main production blockers are durability gaps, not isolated SQL syntax. The project has useful migration skeletons, but the runtime path still relies heavily on in-memory state and optional stores. Before production-like deployment, the DB-backed implementations must cover idempotency, sessions, outbox, audit, webhook dedupe, chat/message persistence, and the migration runner must use `schema_migrations` as a real applied-migration ledger.

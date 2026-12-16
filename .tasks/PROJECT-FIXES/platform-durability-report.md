# Platform Durability Report

Date: 2026-04-29

## Scope
- Closed obvious in-memory production-state findings where a minimal durable PostgreSQL-shaped store was clear.
- Preserved existing in-memory stores as the default/test path.
- Did not wire a production pool or worker lifecycle because no canonical pool boundary exists for these stores yet.

## Boundaries
- Auth/session: `platform/auth`, User contour, infrastructure boundary.
- Telegram webhook dedup: `telegram-notifications`, Telegram Webhook contour, presentation/application boundary with durable infrastructure factory.
- Outbox event store: `platform/outbox`, Internal Event contour, infrastructure boundary.
- Shared usage is limited to platform primitives explicitly allowed by `doc/ARCHITECTURE.md`.

## Changes
- Added `0012_platform_durable_runtime_stores` migration for `auth_sessions`, `telegram_update_dedup` high-watermark and outbox delivery metadata columns.
- Added `PostgresAuthSessionStore` and `createPostgresAuthSessionStore` as async durable session boundaries.
- Added `PostgresTelegramUpdateDeduplicator` and `createPostgresTelegramUpdateDeduplicator` with atomic high-watermark upsert semantics.
- Added `PostgresOutboxEventStore` and `createPostgresOutboxEventStore` for append/list/mark/get outbox operations.
- Added DB/store-shape tests and extended DB verification smoke for durable session, Telegram high-watermark and outbox metadata persistence.
- Updated `bug_findings.md` to mark the relevant findings as partially closed with residuals.
- Updated Memory Bank data-model contract and changelog for the new durable runtime-store shape.

## Verification
- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm test`: passed.
- `npm run db:verify`: passed on configured PostgreSQL/PostGIS database.
- Focused `node --test tests/db/*.test.mjs`: passed, 13/13.

## Residuals
- Production pool/lifecycle wiring is intentionally not added.
- Existing HTTP bootstrap still defaults to in-memory session store unless an app composition layer injects the durable store.
- Realtime subscription/cursor delivery state remains in-memory/foundation-level.
- Outbox worker polling, retry policy and retention cleanup are not implemented.
- Role-change revocation, Telegram initData replay protection and sliding session refresh remain separate security hardening work.

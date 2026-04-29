---
description: Red-fix report for TASK-FT009-003 system family seed determinism.
status: active
---
# TASK-FT009-003 Red-Fix Report

SEMANTIC_VERDICT: resolved

## Fix
- Changed `familyFoundationSeedSql` to restore canonical `systemFamilySeed.id` and canonical values when a historical row conflicts on `tag = 'STATE'`.
- Added a conditional `WHERE ... IS DISTINCT FROM ...` guard so replaying the seed against an already canonical row does not update `updated_at`.

## Regression Coverage
- `tests/integration/family-foundation-seed.test.mjs`: asserts conditional upsert shape, canonical `id` restoration and replay no-op guard.
- `tests/db/verify-db.mjs`: creates a stale `STATE` row, applies the seed, asserts canonical identity/values, replays the seed and asserts `updated_at` stability.
- `tests/db/migrations.test.mjs`: keeps DB verifier coverage anchored.

## Status
- The red-verification semantic-fail is resolved for the required seed/testing/docs scope.

## Verification
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS

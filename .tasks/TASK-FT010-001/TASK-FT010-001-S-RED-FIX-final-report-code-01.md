---
description: Red-fix report for TASK-FT010-001 restore_elder target validation.
status: final
---
# TASK-FT010-001 Red-Fix Report

## Verdict
- PASS. The red-verification semantic-fail is resolved.

## Fix
- `restore_elder` vote creation now requires `targetCharacterId` to match a `familyElders` record in `removed` state for the same family.
- Already-active elders and arbitrary non-elder characters are rejected with `FAMILY_RESTORE_TARGET_NOT_REMOVED_ELDER`.
- Persistence SQL now includes a `family_votes_restore_target_is_removed_elder` trigger guard for `restore_elder` vote rows.

## Tests Added
- Domain: arbitrary non-elder target rejection.
- Domain: already-active elder target rejection.
- Application command: arbitrary non-elder target rejection.
- Application command: already-active elder target rejection.
- Migration smoke: DB trigger guard SQL is present.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS on configured PostgreSQL/PostGIS database.

## Scope
- Changes stayed within `TASK-FT010-001` family-governance domain/application tests, migration guard and task/Memory Bank evidence.
- No UI, congress chat, admin operations, auth/session or HTTP endpoints were changed.

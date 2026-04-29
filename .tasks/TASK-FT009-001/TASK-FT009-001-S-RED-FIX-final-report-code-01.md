---
description: Red verification remediation report for TASK-FT009-001 Family Creation Domain.
status: final
---
# TASK-FT009-001 Red Fix Report

## Findings Addressed
- HIGH: `createFamilyCommand` now rejects `actorCharacterId` unless it matches one of the five founders with `FAMILY_ACTOR_NOT_FOUNDER`.
- MEDIUM: founder confirmation timestamps now must be inside the current attempt window relative to `now`; stale and future `confirmedAt` values are rejected with `FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED` even when evidence is otherwise fresh.
- MEDIUM: `0007_family_foundation` now adds DB triggers so `family_elders` writes require a same-family active `family_members` row and active elder membership cannot be orphaned by member update/delete.

## Regression Evidence
- `tests/integration/family-foundation-application.test.mjs`: non-founder actor rejection.
- `tests/unit/family-foundation-domain.test.mjs`: stale/future confirmation rejection with fresh verified evidence.
- `tests/db/migrations.test.mjs`: migration SQL contains elder/member enforcement functions and triggers.

## Gates
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS.

## Verdict
- semantic-fail resolved for reported red-verification findings.

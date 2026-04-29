---
description: Execution plan for TASK-FT007-001 District Chat Domain.
status: active
---
# TASK-FT007-001 Plan

## Plan
1. Add local `district-chat` domain model/invariants for persistent chats tied only to active district GeoZones.
2. Add infrastructure support and a DB migration for `district_chats`, active-district backfill and triggers that create one chat per active district.
3. Add unit/integration/migration tests proving data ownership and spot exclusion.
4. Update protocol/task reports, backlog status and Memory Bank changelog.
5. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` because the migration changed.

## Fallback
- No richer per-task protocol existed before this run, so implementation uses the W2 task card, FT-007 feature spec, IMPL-FT-007, data/security/API contracts and testing docs.

---
description: Execution plan for TASK-FT014-001 Mini-Game Foundation Models.
status: active
---
# TASK-FT014-001 Plan

## Steps
1. Inspect current slice, migration and test patterns.
2. Add domain model definitions for mini-game definitions, rooms, sessions and participants without lifecycle commands or gameplay/reward fields.
3. Add persistence migration for foundation tables with owning-slice metadata, safe references and no gameplay/reward columns.
4. Add unit/integration tests covering model invariants and migration SQL leakage checks.
5. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run db:verify` because a migration changes.
6. If verification passes, update backlog status/counts, Memory Bank navigation/changelog and task reports.

## Guardrails
- Keep implementation limited to `backend/src/slices/local-minigame-foundation/domain`, `backend/src/db/migrations`, and tests, plus required indexes/docs/protocol artifacts.
- Do not implement create/join/start/leave/cancel commands.
- Do not emit events or add outbox payloads in this task.

---
description: Execution plan for TASK-FT008-001 Friendship Progress.
status: active
---
# TASK-FT008-001 Plan

## Plan
1. Add local friendship domain model for same-public-glade progress evaluation.
2. Add application service that accepts explicit glade-chat progress events and computes button lock state.
3. Export friendship contracts from backend index.
4. Add unit/integration tests for same-chat counters, locked button, and non-public/non-glade exclusions.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
6. If PASS, update backlog/router counts, changelog, verification and reports.

## Acceptance Basis
- FT-008: only same public glade chat messages count.
- EP-003: both characters must write at least `10` messages each.
- Data contract: friendship may read glade-chat message counts; it must not mutate glade-chat state.
- Task scope excludes handshake confirmation and persistence/API wiring.

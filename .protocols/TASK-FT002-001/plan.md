---
description: Execution plan for TASK-FT002-001 Location Decision And Settings Domain.
status: active
---
# TASK-FT002-001 Plan

## Acceptance Targets
- Implement location freshness, accuracy and impossible-speed decisions.
- Preserve display vs verified semantics: suspicious reports may update display but cannot authorize exact actions.
- Implement suspicious/stale/denied location state semantics.
- Implement settings defaults and ranges: active interval `3/5/10/15 sec` default `10`, background target `300 sec`, offline marker visibility `5-60 min` default `5`.
- Add deterministic unit/integration tests.

## Steps
1. Add local map-presence domain policy for location reports, exact-action authorization and settings validation.
2. Add minimal application orchestration that consumes domain policy without persistence/runtime dependencies.
3. Export map-presence through slice index and backend root.
4. Add tests under `tests/unit` and `tests/integration`.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
6. If PASS, update protocol, reports, backlog/status counts and Memory Bank changelog.

## Non-Goals
- No HTTP endpoints, database migrations/repositories, auth/session integration, SSE/outbox publishing, UI or map provider runtime.

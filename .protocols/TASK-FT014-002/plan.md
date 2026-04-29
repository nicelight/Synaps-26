---
description: Execution plan for TASK-FT014-002 Mini-Game Room Lifecycle.
status: active
---
# TASK-FT014-002 Plan

## Steps
1. Add domain lifecycle transitions and eligibility decisions for mini-game rooms.
2. Add application service with repository/idempotency/outbox boundary interfaces.
3. Add lifecycle tests for create/join/start/leave/cancel, social spot, display-vs-verified location and idempotency.
4. Update task reports, backlog status and changelog after PASS gates.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.

## Verification Targets
- Room lifecycle transitions are deterministic and reject invalid states.
- Location eligibility depends on clean verified location/exact-action authorization.
- `display_location` is not part of eligibility input and cannot authorize create/join/start.
- `operation_id` replay with same payload returns equivalent result; mismatch fails.
- Outbox drafts follow `mini_game.*` payload allowlist without forbidden fields.

---
description: Execution plan for TASK-FT009-002 Family Invites And Leave Flow.
status: active
---
# TASK-FT009-002 Plan

## Rich Inputs Found
- Task card in `.memory-bank/tasks/backlog-w2.md` includes Source/Constraints through touched files, tests, verification and docs pointers.
- `IMPL-FT-009` names invite and leave lifecycle as expected implementation step.
- `security-and-platform` and `mutation-contract` provide `family.*` EventPayloadSpec and idempotency rules.

## Implementation Steps
1. Add local domain state rules for family invites and `7` day leave request lifecycle.
2. Add application command wrappers with actor-scoped `operation_id` idempotency and safe outbox drafts.
3. Extend family event contract helpers for invite/join/leave event types.
4. Extend migration only where current persistence is missing invite rows or leave cancellation timestamp.
5. Add unit, integration and EventPayloadSpec tests.
6. Run required gates and update reports/backlog only on PASS.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run db:verify` because migration changed

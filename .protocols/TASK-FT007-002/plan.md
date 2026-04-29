---
description: Execution plan for TASK-FT007-002 District Write Access.
status: active
---
# TASK-FT007-002 Plan

## Plan
1. Add local `district-chat` application command for write authorization and message send.
2. Enforce verified-location containment against district polygon/multipolygon geometry.
3. Deny stale/suspicious/denied/non-clean/display-only evidence and low boundary accuracy.
4. Add idempotency keyed by actor + operation type + `operation_id` with mismatch detection.
5. Add safe `district_chat.message_sent` outbox draft under existing EventPayloadSpec.
6. Add presentation handler for `/api/v1/districts/{district_id}/chat/messages` with stable error envelope.
7. Add integration and event-contract tests.
8. Run `npm run lint`, `npm run typecheck`, `npm test`.
9. On PASS, update task status/counts, changelog and reports.

## Fallback Notes
- No runtime DB repository is introduced in this task because FT-007-001 covered persistence identity and this task is scoped to application/presentation contracts.
- No UI/e2e implementation is included because `TASK-FT007-003` owns UI.

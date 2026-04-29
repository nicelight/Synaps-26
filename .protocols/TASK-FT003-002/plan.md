---
description: Execution plan for TASK-FT003-002 Current Status Mutation.
status: active
---
# TASK-FT003-002 Plan

## Steps
1. Add domain rules for preset/custom status selection and custom unlock eligibility.
2. Add application mutation contract with explicit actor, eligibility, operation idempotency and `character.status_updated` outbox draft.
3. Add presentation route/handler metadata and public-safe error mapping.
4. Add unit/integration/contract tests for custom gate, idempotency and EventPayloadSpec allowlist.
5. Run `npm run lint`, `npm run typecheck`, `npm test`; update backlog and Memory Bank only on PASS.

## Verification Targets
- Custom status rejected unless active family membership or at least `7` friends is supplied.
- Preset selection rejects inactive/missing preset before mutation draft.
- Same `operation_id` and same payload replay returns original result; same key with different payload fails.
- `character.status_updated` payload uses `character.*` EventPayloadSpec and contains no sensitive fields.

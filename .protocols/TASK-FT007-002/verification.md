---
description: Verification evidence for TASK-FT007-002 District Write Access.
status: active
---
# TASK-FT007-002 Verification

## Acceptance Coverage
- Verified district containment: covered by `tests/integration/district-chat-write-access.test.mjs`.
- Stale/suspicious location denial: covered by `tests/integration/district-chat-write-access.test.mjs`.
- Boundary accuracy handling: covered by `tests/integration/district-chat-write-access.test.mjs`.
- Leaving district removes write permission: covered by `tests/integration/district-chat-write-access.test.mjs`.
- Idempotent send with `operation_id`: covered by `tests/integration/district-chat-write-access.test.mjs`.
- Stable API error envelope: covered by `tests/integration/district-chat-write-access.test.mjs`.
- Safe outbox/message contract: covered by `tests/integration/contracts/events/district-chat-events-contract.test.mjs`.

## Gate Results
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Verdict
- PASS.

## Red Verification
- SEMANTIC_VERDICT: pass.
- Fix: same-payload idempotency replay and different-payload mismatch are checked before mutable district-location authorization for existing records.
- Regression coverage: `tests/integration/district-chat-write-access.test.mjs` covers replay after actor leaves district and mismatch after actor leaves district.
- Report: `.tasks/TASK-FT007-002/TASK-FT007-002-S-RED-VERIFY-final-report-code-01.md`.
- R2 report: `.tasks/TASK-FT007-002/TASK-FT007-002-S-RED-VERIFY-R2-final-report-code-01.md`.

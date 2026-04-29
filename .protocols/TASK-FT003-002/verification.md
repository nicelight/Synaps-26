---
description: Verification evidence for TASK-FT003-002 Current Status Mutation.
status: draft
---
# TASK-FT003-002 Verification

## Gates
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Acceptance Evidence
- Active topic/preset selection is enforced by `assertActiveStatusPresetSelection` and covered by unit tests.
- Custom status is locked unless explicit eligibility input has active family membership or `establishedFriendsCount >= 7`; covered by unit and handler tests with `CUSTOM_STATUS_LOCKED`.
- `operation_id` idempotency semantics are covered by integration tests for replay and mismatch.
- `character.status_updated` outbox draft uses the `character.*` EventPayloadSpec contract with allowed fields only and forbidden-field recursive checks.

## Verdict
PASS.

## Semantic Verification
- SEMANTIC_VERDICT: pass.
- Fix: status mutation request fingerprint hashes only stable client command payload, not mutable family/friend eligibility context.
- Evidence: integration tests cover prior locked retry after eligibility unlock, prior successful custom retry after eligibility loss, and divergent payload mismatch.
- Gates after fix: `npm run lint`, `npm run typecheck`, `npm test` PASS.
- Original report: `.tasks/TASK-FT003-002/TASK-FT003-002-S-RED-VERIFY-final-report-code-01.md`.
- R2 report: `.tasks/TASK-FT003-002/TASK-FT003-002-S-RED-VERIFY-R2-final-report-code-01.md`.

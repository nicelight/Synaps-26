---
description: Verification evidence for TASK-FT009-002 Family Invites And Leave Flow.
status: active
---
# TASK-FT009-002 Verification

## Status
- PASS

## SEMANTIC_VERDICT
- pass

## Red Verification
- Report: `.tasks/TASK-FT009-002/TASK-FT009-002-S-RED-VERIFY-final-report-code-01.md`
- Blocking issue: DB trigger blocks leave for members with any elder row, including removed elders, so the valid "remove from council, then leave" path cannot persist.
- Blocking issue: DB constraints do not enforce one active/leaving family membership per character or one pending invite per family/character.

## Red Verification R2
- Report: `.tasks/TASK-FT009-002/TASK-FT009-002-S-RED-VERIFY-R2-final-report-code-01.md`
- Final semantic verdict after semantic-fix: `pass`.
- Active-only elder trigger: PASS.
- Unique active/leaving membership: PASS.
- Unique pending invite: PASS.
- Distinct reject/expire event types: PASS.
- No new idempotency/event/privacy/governance scope issue found.

## Evidence
- `npm run typecheck`: PASS.
- `npm run lint`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS.

## Acceptance Coverage
- Invite permissions: active elders only; self-invite and existing active/leaving membership denied.
- Invite lifecycle: accept, reject and explicit expiry paths covered.
- Leave lifecycle: `7` day request, early completion denial, cancel before completion and completion after countdown covered.
- Invariants: active elder leave denied until council membership is removed; membership changes to `left` only after completion.
- Idempotency: invite, accept, leave, cancel and complete commands require `operation_id` through application command wrappers.
- Safe events: `family.*` payload allowlist and self/family topic authorization covered; forbidden private fields rejected.

---
description: Verification report for TASK-FT009-002 Family Invites And Leave Flow.
status: final
---
# TASK-FT009-002 Verification Report

## Verdict
- PASS

## Evidence
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS

## Acceptance Criteria
- Invite permissions: PASS.
- Invite accept/reject/expiry: PASS.
- `7` day leave request, cancel and completion: PASS.
- Active member and elder constraints: PASS.
- `operation_id` idempotency for mutating application commands: PASS.
- Safe `family.*` event payloads and topic authorization: PASS.

## Residual Scope
- Red-verification not run in this task by instruction.
- UI, auth/session, governance, congress and admin operations are out of scope.

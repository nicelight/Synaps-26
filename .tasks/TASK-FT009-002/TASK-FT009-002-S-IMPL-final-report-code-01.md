---
description: Implementation report for TASK-FT009-002 Family Invites And Leave Flow.
status: final
---
# TASK-FT009-002 Implementation Report

## Summary
- Implemented `family-foundation` invite lifecycle: active elder invite permission, invited-character accept/reject, explicit expiry and active/leaving member denial.
- Implemented `7` day leave flow: request, cancel before completion, completion only after countdown and active elder leave denial.
- Added application command wrappers with actor-scoped `operation_id` idempotency and safe `family.*` outbox drafts.
- Extended migration `0007_family_foundation` with `family_invites` and `leave_cancelled_at`.

## Scope Boundaries
- No UI.
- No governance vote.
- No congress chat.
- No auth/session wiring.
- No admin operations.

## Verification
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS

## Verdict
- PASS

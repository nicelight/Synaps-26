---
description: Red-verification fix report for TASK-FT003-002 Current Status Mutation.
status: final
---
# TASK-FT003-002 Red Fix Report

## Scope
- Fixed only `status-selection` current status mutation idempotency semantics and related tests/docs.
- No UI, auth/session, family/friendship repository, map or persistence repository work was added.

## Fix
- Changed idempotency request fingerprinting to hash only `SetCharacterStatusRequest`, which is the stable client command payload.
- Excluded mutable derived eligibility context (`hasActiveFamilyMembership`, `establishedFriendsCount`) from the fingerprint.
- Stored terminal idempotency outcomes for both successful status updates and domain/application errors, allowing a prior `CUSTOM_STATUS_LOCKED` result to replay after eligibility later changes.
- Preserved `IDEMPOTENCY_MISMATCH` for the same actor and `operation_id` with a different command payload.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Verdict
- semantic-fail resolved.

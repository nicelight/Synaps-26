# TASK-FT008-002 Red Fix Report

## Summary
- Fixed `confirmFriendshipHandshakeCommand` idempotency fingerprint so it excludes mutable server-derived `existingRequest` state.
- Preserved stable client intent fields in the hash: request id, actor/counterpart ids and exact-action evidence payload.
- Added regression tests for retry after request creation and divergent payload mismatch after request creation.

## Verification
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS

## Verdict
- Semantic failure is resolved in implementation and regression coverage.

---
description: Implementation plan for FT-008 Friendship.
status: draft
---
# IMPL-FT-008 Friendship

## Source Artifacts
- `.memory-bank/features/FT-008-friendship.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/contracts/mutation-contract.md`

## Goals
- Implement conversation progress, near-synchronous confirmation windows and bidirectional friendship.

## Steps
- Implement progress read from same glade chat message counts.
- Implement request/confirm state machine with JIT location freshness and `5 m` distance.
- Add UI for unlocked friend button and expiry feedback.

## Expected Touched Files
- `backend/src/slices/friendship/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/friendship/**`
- `tests/**`

## Tests
- Progress counters, handshake distance, idempotent confirm and expiry-window tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Button unlocks after both users send `10` messages in the same glade chat.
- Friendship is established only after timely mutual close-range confirmation.

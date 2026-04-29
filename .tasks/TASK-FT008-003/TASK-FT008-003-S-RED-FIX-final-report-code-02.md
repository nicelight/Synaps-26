---
description: Red verification fix report for TASK-FT008-003 Friendship UI And Admin Removal Hook.
status: final
---
# TASK-FT008-003 Red Fix Report

## Summary
- Fixed admin removal hook semantics so frontend-provided `backendEnabled` can no longer enable the hook while backend/admin foundation is absent.
- Fixed handshake command semantics so `startFriendshipHandshake()` requires a progress-unlock token derived from unlocked UI state, not a caller-provided raw `chatId`.
- Added e2e regressions for both bypass attempts.

## Scope Boundaries
- Slice: `friendship`.
- Contour: User Telegram Mini App; admin removal remains contract-only and disabled.
- Touched layers: frontend presentation/app helpers and e2e/static tests.
- Shared extraction: not introduced.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Semantic Verdict
- `semantic-fail` from red verification is resolved for the two reported findings.

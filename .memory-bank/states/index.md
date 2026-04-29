---
description: Индекс state-machine specs и lifecycle rules.
status: active
---
# States Index

## Required Before Implementation
- `LocationState`: clean, suspicious, stale, denied.
- `TrustLevel`: clean, watch, restricted, review_required.
- `GladeChat`: creation, activation, close prompt, pinning, privacy and deletion.
- `GladeChatParticipant`: reader, member, guard, leader, removed, retained access.
- `FriendshipRequest`: progress unlocked, requested, waiting counterpart, established, expired.
- `FamilyLeaveRequest`: none, requested, cancelled, completed.
- `FamilyVote`: open, approved, rejected, blocked.
- `MiniGameRoom`: waiting, started, cancelled, expired.
- `Report`: open, reviewing, resolved, rejected.

## Baseline Spec
- [.memory-bank/states/state-machines-baseline.md](state-machines-baseline.md): baseline lifecycle rules for high-risk MVP states.

## Routing
- Use feature docs in [.memory-bank/features/index.md](../features/index.md): feature-level acceptance and edge cases.
- Use [.memory-bank/contracts/security-and-platform.md](../contracts/security-and-platform.md): security/idempotency/event constraints that apply to states.

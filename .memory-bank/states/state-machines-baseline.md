---
description: Baseline lifecycle/state-machine specs required before implementation of high-risk MVP slices.
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - doc/EndpointMap.md
---
# State Machines Baseline

## LocationState
- States: `clean`, `suspicious`, `stale`, `denied`.
- `denied` blocks completed onboarding and exact actions.
- `stale` blocks exact actions until forced refresh succeeds.
- `suspicious` may allow soft map display but blocks precise actions.

## TrustLevel
- States: `clean`, `watch`, `restricted`, `review_required`.
- `restricted` shows mini-game warnings but does not block MVP participation.
- Trust transitions require anomaly/audit event evidence.

## GladeChat
- States: draft/first-message, `active`, close-prompt, `pinned`, `private`, `ended`.
- Inactivity starts close prompt after `5 min`; no answer for `1 min` ends chat.
- Pinning requires title and counts against per-player pin limit.

## GladeChatParticipant
- States/roles: reader, member, guard, leader, removed, retained access.
- First send turns reader into member.
- First `5` participants after initiator become guards.
- Removed participant loses normal participation but retained-access rules may preserve already-earned read access where specified.

## FriendshipRequest
- States: progress locked, progress unlocked, requested, waiting counterpart, established, expired.
- Establishment requires same-chat message progress, freshness <= `10 sec`, distance <= `5 m` and counterpart action window.

## FamilyLeaveRequest
- States: none, requested, cancelled, completed.
- Requested state lasts `7 days` unless cancelled.

## FamilyVote
- States: open, approved, rejected, blocked.
- Invalid/incomplete council blocks new decisions until restored.

## MiniGameRoom
- States: waiting, started, cancelled, expired.
- Join/start require verified location checks and trust warning evaluation.

## Report
- States: open, reviewing, resolved, rejected.
- Moderator context access must be tied to report/case state and audited.

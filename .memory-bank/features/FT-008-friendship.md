---
description: FT-008 Friendship through public conversation progress and handshake distance.
status: draft
epic: EP-003
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-008 Friendship

## Use Cases
- User tracks friendship progress with another character in one public glade chat.
- Both users unlock friendship after at least `10` messages each.
- Users confirm friendship by nearly synchronous action and physical closeness.

## Acceptance Criteria
- Progress counts messages only in the same public glade chat.
- Button unlocks only after both characters have `10` messages each.
- Confirmation requires just-in-time location freshness <= `10 sec` and distance <= `5 m`.
- Success creates bidirectional established friendship.
- Non-premium user cannot self-remove a friend without admin path.

## Edge Cases & Failure Modes
- Users are not close enough: request window expires or fails.
- Second user does not confirm in time: friendship is not created.
- Location stale or inaccurate: precise action is blocked.

## Verification Targets
- Endpoint map: `/friendship/progress`, `/friendship/requests`, `/friendship/requests/{request_id}/confirm`.
- Errors: `FRIENDSHIP_PROGRESS_INSUFFICIENT`, `HANDSHAKE_DISTANCE_REQUIRED`.

## Test Strategy Pointers
- Unit tests for progress counters and window state.
- Integration tests for handshake location and idempotent confirmation.

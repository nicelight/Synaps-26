---
description: FT-014 Local mini-game foundation without full gameplay or rewards.
status: draft
epic: EP-005
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-014 Local Minigame Foundation

## Use Cases
- User creates a mini-game room when location rules allow.
- User joins, starts, leaves or cancels mini-game session foundation flow.
- UI shows trust warnings for restricted players.

## Acceptance Criteria
- Models exist for definitions, rooms, sessions and participants.
- Room creation/join uses `verified_location`, not `display_location`.
- `trust_level = restricted` shows warning but does not block MVP participation.
- Full gameplay, rewards and datasets are out of MVP scope.

## Edge Cases & Failure Modes
- Location stale or missing: room creation/join fails.
- Room full or already started: join fails.
- Social-spot-required game cannot start outside social spot if definition requires it.

## Verification Targets
- Endpoint map: `/mini-games/definitions`, `/mini-games/rooms`, `/mini-games/rooms/{room_id}/join`, `/mini-games/rooms/{room_id}/start`.
- Errors: `MINI_GAME_LOCATION_REQUIRED`, `MINI_GAME_ROOM_FULL`.

## Test Strategy Pointers
- Integration tests for room lifecycle and trust warning payloads.
- Contract tests for mini-game response DTOs.

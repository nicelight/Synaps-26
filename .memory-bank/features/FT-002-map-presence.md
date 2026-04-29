---
description: FT-002 Map presence, beams, nearby characters and location verification.
status: draft
epic: EP-001
source_of_truth:
  - doc/PRD.md
  - doc/BRIEF.md
  - doc/EndpointMap.md
---
# FT-002 Map Presence

## Use Cases
- User opens Mini App and lands on the map.
- User sees nearby character beams and status text in the viewport.
- User reports active/background location and receives location state decisions.

## Acceptance Criteria
- Map renders beams, not avatars.
- Beam inner point color reflects `male`, `female` or `bot`.
- Viewport returns no more than `30` visible characters.
- If viewport has more than `30` characters, selection order is: characters in user's glade, then online characters, then nearest to viewport center, then recent active.
- `display_location` can render map position; `verified_location` is required for exact actions.
- Other users' `display_location` MUST follow `.memory-bank/contracts/security-and-platform.md` precision/redaction policy; raw `verified_location` is never exposed in normal map/SSE payloads.
- Suspicious location can update soft display but cannot authorize precise actions.
- Character settings support active update intervals `3/5/10/15 sec`, default `10 sec`, background target `300 sec`, and offline marker visibility `5-60 min` with default `5 min`.

## Edge Cases & Failure Modes
- More than `30` characters in viewport: return density behavior and require zoom/pan narrowing.
- Location too stale, inaccurate or impossible-speed: exact actions fail.
- Invisible characters are hidden from normal non-premium users.
- Premium, moderator and admin visibility of invisible characters uses the same redacted display-location policy unless a case-bound staff access grant explicitly permits a more sensitive view.

## Verification Targets
- Endpoint map: `/presence/location-reports`, `/presence/force-location-check`, `/map/characters`, `/presence/me`.
- Endpoint map: `/characters/me/settings` for update preferences and offline marker visibility.
- Defaults: active interval `3/5/10/15 sec`, background `300 sec`, offline marker `5-60 min`.
- MapLibre provider and fallback behavior: [.memory-bank/adrs/ADR-005-map-provider.md](../adrs/ADR-005-map-provider.md).

## Test Strategy Pointers
- Unit tests for location decision rules.
- Integration tests for viewport density, ordering, visibility and anti-cheat.
- E2E test for first screen map and marker rendering.

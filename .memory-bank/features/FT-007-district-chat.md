---
description: FT-007 Persistent district chat with write access by verified district location.
status: draft
epic: EP-002
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# FT-007 District Chat

## Use Cases
- User enters a district and reads persistent district chat.
- User writes to district chat while verified location is inside district.
- User can participate in district chat alongside glade chat or whisper.

## Acceptance Criteria
- Every district has a persistent `районка` chat.
- Write access requires `verified_location` inside the district.
- Leaving district removes write permission for that district.
- District chat history is persistent.
- New persistent district chat rows can only be created for active district GeoZones; disabled/non-active districts must reject direct chat creation at the DB boundary while preserving existing history if a district is disabled later.

## Edge Cases & Failure Modes
- Location near boundary may require stricter accuracy.
- Stale or denied location blocks write access.

## Verification Targets
- Endpoint map: `/districts/current`, `/districts/{district_id}/chat/messages`.
- Errors: `DISTRICT_NOT_FOUND`, `DISTRICT_WRITE_FORBIDDEN`, `LOCATION_NOT_IN_DISTRICT`.

## Test Strategy Pointers
- Integration tests for district containment and write permission.
- E2E test for write blocked after leaving district.

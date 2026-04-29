---
description: Handoff for TASK-W0-009 Family Meet-In-One-Place Spec.
status: active
---
# TASK-W0-009 Handoff

## Summary
FT-009 now defines an implementation-ready family creation location rule using backend `verified_location` only.

## Implementation Notes For Later Code Tasks
- `family-foundation` must request/read `map-presence` verified-location decisions for all five founders.
- Do not use `display_location`, map marker payloads or client-provided display coordinates for family creation authorization.
- Reject the whole creation attempt if any founder fails freshness, accuracy, location-state, pairwise distance or synchronization checks.
- Do not persist partial Family/FamilyMember/FamilyElder state until all founder checks pass.

## Verification
- PASS: `npm run lint`, `npm run typecheck`, `npm test`.

## Status
- Backlog moved `ready -> in_progress -> done` after verification PASS.

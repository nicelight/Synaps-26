---
description: FT-009 Family creation, founder full-mesh, membership and leave flow.
status: draft
epic: EP-004
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-009 Family Foundation

## Use Cases
- Five mutually established friends create a family together.
- Elders invite new members.
- Member starts or cancels a `7` day leave request.

## Acceptance Criteria
- Family creation requires exactly `5` founders.
- All `10` founder pairs must have established friendship.
- Founders must satisfy the family meet-in-one-place location rule using backend-owned `verified_location` only; `display_location` MUST NOT authorize, deny or weaken family creation.
- Meet-in-one-place requires all `5` founders to have accepted server-verified location samples with freshness <= `10 sec`, reported accuracy <= `25 m`, non-`suspicious`/non-`stale`/non-`denied` `LocationState`, and pairwise distance <= `25 m` between every founder pair.
- Founder synchronization requires all `5` founders to participate in the same creation attempt and complete their just-in-time location refresh within one `30 sec` attempt window; any founder refresh outside the window restarts or fails the attempt without partial creation.
- Family creation succeeds only when full-mesh friendship and meet-in-one-place validation are evaluated in one backend transaction or equivalent single application decision; no family/member/elder state may be persisted until all founder checks pass.
- System family `Государство` is seeded as `state`.
- New family can be `white`; `gray` remains reserved.
- Leave request lasts `7` days and is cancellable before completion.

## Edge Cases & Failure Modes
- Family name/tag invalid, reserved or already taken.
- Founder full-mesh is incomplete.
- Founder verified location is stale, inaccurate, suspicious, denied or missing.
- Any founder is farther than `25 m` from another founder by backend geodesic/PostGIS distance.
- Founder confirmations are not synchronized inside the `30 sec` attempt window.
- Client supplies only map/display coordinates or another user's `display_location`: backend rejects the exact action path and must require a verified-location refresh.

## Verification Targets
- Endpoint map: `/families`, `/families/check-founders`, `/families/{family_id}/invites`, `/families/{family_id}/leave-requests`.
- Errors: `FAMILY_FOUNDERS_NOT_FULL_MESH`, `FAMILY_TAG_TAKEN`, `FAMILY_FOUNDERS_LOCATION_STALE`, `FAMILY_FOUNDERS_LOCATION_ACCURACY_LOW`, `FAMILY_FOUNDERS_LOCATION_SUSPICIOUS`, `FAMILY_FOUNDERS_NOT_IN_ONE_PLACE`, `FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED`.
- Location validation source: `map-presence` `verified_location` read contract only; response DTOs and events expose decision/errors, never founder exact coordinates or location proof inputs.

## Test Strategy Pointers
- Unit tests for name/tag normalization and reserved words.
- Integration tests for full-mesh and leave lifecycle.
- Integration tests for founder location thresholds: `<=25 m` pairwise pass, `>25 m` pairwise fail, freshness `>10 sec` fail, accuracy `>25 m` fail, suspicious/stale/denied fail, `30 sec` synchronization window expiry fail.
- Privacy/security tests that `display_location`, public map marker payloads and client-supplied coordinates cannot authorize family creation and that `family.*` events omit founder exact-location proof.

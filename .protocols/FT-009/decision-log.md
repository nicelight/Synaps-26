---
description: Decision log for FT-009 decomposition.
status: active
---
# FT-009 Decision Log

- Decision: Family foundation owns Family, FamilyMember, initial elders and leave request lifecycle.
- Decision: It reads established friendship graph and verified location; it does not mutate friendship or presence.
- Decision: Family meet-in-one-place for MVP is concrete and backend-enforced: exactly `5` founders, all full-mesh friends, pairwise distance <= `25 m`, verified-location freshness <= `10 sec`, reported accuracy <= `25 m`, and no suspicious/stale/denied location state.
- Decision: Founder synchronization uses one creation attempt window of `30 sec`; all five just-in-time verified-location refreshes must be accepted inside that window or the family creation attempt fails/restarts without partial state.
- Decision: `family-foundation` may read `map-presence` `verified_location` decisions for exact-action authorization, but MUST NOT use `display_location`, map marker payloads or client-supplied display coordinates for creation eligibility.
- Closed: TASK-W0-009 removes the previous blocker for the family meet-in-one-place threshold.

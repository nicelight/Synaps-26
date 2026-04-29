---
description: FT-010 Family elders, votes and council-validity rules.
status: draft
epic: EP-004
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# FT-010 Family Governance

## Use Cases
- Elder creates a family vote.
- Elders cast ballots.
- System approves, rejects or blocks votes according to council rules.

## Acceptance Criteria
- Council has `5` elders.
- Normal family decisions require `4 of 5` votes.
- Removing a normal member requires `3 of 5` elders.
- Removing an elder requires `4 of 5` elders.
- If one elder is missing, new decisions are blocked until the fifth elder is restored unanimously.
- Vote history is retained as auditable family decision history.

## Edge Cases & Failure Modes
- Non-elder attempts to vote: reject.
- Incomplete council attempts decision: block.
- Duplicate ballot with same `operation_id`: idempotent response.

## Verification Targets
- Endpoint map: `/families/{family_id}/votes`, `/families/{family_id}/votes/{vote_id}/ballots`.
- Events: `family.vote_created`, `family.vote_cast`, `family.vote_approved`, `family.vote_rejected`.

## Test Strategy Pointers
- Unit tests for vote thresholds and blocked council state.
- Integration tests for idempotent ballots and audit history.

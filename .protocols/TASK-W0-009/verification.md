---
description: Verification evidence for TASK-W0-009 Family Meet-In-One-Place Spec.
status: active
---
# TASK-W0-009 Verification

## Acceptance Review
- PASS: FT-009 now has concrete backend-enforceable family meet-in-one-place rules.
- PASS: Distance threshold is pairwise founder distance <= `25 m`.
- PASS: Freshness threshold is verified-location sample age <= `10 sec`.
- PASS: Accuracy threshold is reported accuracy <= `25 m`.
- PASS: Accepted location states exclude `suspicious`, `stale` and `denied`.
- PASS: Founder synchronization requires all five just-in-time verified-location refreshes inside one `30 sec` attempt window.
- PASS: The spec explicitly forbids using `display_location`, map markers or client-supplied display coordinates for family creation authorization.

## Commands
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS. Evidence: smoke/DB tests 9/9; unit harness 1/1; integration harness 1/1; e2e harness 1/1.

## Verdict
- PASS.

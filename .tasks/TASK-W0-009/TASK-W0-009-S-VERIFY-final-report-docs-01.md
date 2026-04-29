---
description: Verification report for TASK-W0-009.
status: active
---
# TASK-W0-009 Verification Report

## Acceptance Criteria
- Concrete distance threshold: PASS, pairwise founder distance <= `25 m`.
- Concrete freshness threshold: PASS, verified-location freshness <= `10 sec`.
- Concrete accuracy threshold: PASS, reported accuracy <= `25 m`.
- Founder synchronization: PASS, all five accepted refreshes inside one `30 sec` attempt window.
- Backend-only exact action: PASS, `verified_location` only; `display_location` is explicitly non-authoritative.

## Commands
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Verdict
- PASS.

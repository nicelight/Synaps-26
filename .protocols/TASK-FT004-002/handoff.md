---
description: Handoff notes for TASK-FT004-002 User Spot Queries.
status: active
---
# TASK-FT004-002 Handoff

Status: done.

## Notes
- Implemented only backend user spot queries; no admin geo commands/UI and no map UI were added.
- Nearby details depend on circular spot geometry: a viewer inside the spot circle or within the allowed proximity of its boundary can receive nearby MVP options.
- Nearby details require explicit clean exact-action location evidence: `viewer.locationState === "clean"`, `viewer.verifiedLocation` and `viewer.canAuthorizeExactActions === true`; display-only, stale or suspicious evidence yields far-only details.
- Red verification report `TASK-FT004-002-S-RED-VERIFY-final-report-code-01.md` was fixed by `TASK-FT004-002-S-RED-FIX-final-report-code-01.md`.

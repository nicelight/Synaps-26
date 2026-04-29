---
description: Red verification fix report for TASK-FT004-002 User Spot Queries.
status: final
---
# TASK-FT004-002 Red Fix Report

## Summary
- Resolved the red-verification semantic-fail for distance-dependent user spot details.
- Nearby eligibility now accounts for circular MVP spot geometry by allowing viewers inside the spot circle or within the configured proximity of the circle boundary.
- Nearby MVP options now require explicit clean exact-action location evidence: `locationState: "clean"`, a `verifiedLocation` snapshot and `canAuthorizeExactActions: true`.

## Scope
- Included: `geo-zones-and-spots` user spot query application policy and integration tests.
- Excluded: auth/session runtime wiring, map UI, admin geo commands/UI, durable location policy defaults.

## Regression Coverage
- Inside large-radius spot receives nearby MVP options.
- Viewer near spot boundary receives nearby MVP options.
- Viewer far outside the circular spot boundary remains far-only.
- Display-only location context remains far-only.
- Stale and suspicious verified evidence remain far-only.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Verdict
PASS. Semantic-fail resolved for the reported findings.

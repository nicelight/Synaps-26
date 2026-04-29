---
description: Red-verification fix report for TASK-FT002-001 Location Decision And Settings Domain.
status: final
---
# TASK-FT002-001 Red Verification Fix Report

## Summary
- Removed exported durable default location thresholds and made `LocationDecisionPolicy` explicit for domain/application callers and tests.
- Removed sticky `previous_suspicious` behavior so a clean fresh accurate speed-valid report can recover verified eligibility.
- Changed stale report handling to preserve prior display location when available instead of publishing stale report coordinates.

## Tests Updated
- Explicit threshold policy is passed in unit and integration tests.
- Unit coverage now includes clean recovery after suspicious state, stale display preservation, stale-without-previous null display, suspicious display update and exact-action authorization.

## Scope Notes
- Scope stayed inside `TASK-FT002-001`: `map-presence` domain/application, tests, protocol/task/Memory Bank notes.
- Concrete product policy wiring remains a later approved spec/implementation concern.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Semantic Result
- Red-verification semantic-fail is resolved by the fix set above.

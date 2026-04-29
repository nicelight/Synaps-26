---
description: Verification evidence for TASK-FT009-001 Family Creation Domain.
status: active
---
# TASK-FT009-001 Verification

## Status
- Verified.

## Gates
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS

## Evidence
- Unit: `tests/unit/family-foundation-domain.test.mjs` covers exactly `5` founders, full mesh, name/tag/type validation, verified-location-only evidence, freshness/accuracy/state/distance/sync-window failures.
- Integration: `tests/integration/family-foundation-application.test.mjs` covers actor-scoped `operation_id` replay/mismatch and safe `family.created` outbox draft.
- Event contract: `tests/integration/contracts/events/family-events-contract.test.mjs` covers `family.*` allowlist, forbidden location proof fields and active-member topic authorization.
- DB: `tests/db/migrations.test.mjs` covers migration ordering and family tables; `npm run db:verify` passed against configured PostgreSQL/PostGIS.

## Drift Note
- User prompt mentioned `3-5 founders`; normative `REQ-014`, FT-009 and task card require exactly `5`. Implementation follows project source-of-truth exactly `5` and records the prompt/spec drift here.

## Verdict
- PASS

## SEMANTIC_VERDICT
- pass

## Red Verify
- Report: `.tasks/TASK-FT009-001/TASK-FT009-001-S-RED-VERIFY-final-report-code-01.md`
- Reason: application accepts non-founder actors for family creation, founder confirmation window is not anchored to the current attempt, and persistence can represent elders who are not active same-family members.

## Red Verify R2
- Report: `.tasks/TASK-FT009-001/TASK-FT009-001-S-RED-VERIFY-R2-final-report-code-01.md`
- Result: prior semantic-fail findings are resolved; actor must be a founder, founder confirmations are anchored to the current attempt/now and reject stale/future attempts, `family_elders` requires active same-family membership, and no new event/idempotency/governance scope issue was found.

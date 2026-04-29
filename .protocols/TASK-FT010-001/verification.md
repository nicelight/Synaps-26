---
description: Verification evidence for TASK-FT010-001 Family Vote Domain.
status: active
---
# TASK-FT010-001 Verification

## Status
- Verdict: PASS after red-fix and R2 red verification.

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS on configured PostgreSQL/PostGIS database.

## Acceptance Coverage
- `4 of 5` normal decisions: covered by `tests/unit/family-governance-domain.test.mjs`.
- `3 of 5` member removal: covered by `tests/unit/family-governance-domain.test.mjs`.
- Elder removal threshold: covered by `tests/unit/family-governance-domain.test.mjs`.
- Invalid/incomplete council blocks new non-restoration decisions: covered by unit and integration tests.
- Elders-only proposal/vote constraints: covered by unit tests.
- Idempotent mutating operations and safe `family.vote_*` events: covered by integration tests and EventPayloadSpec contract tests.
- `restore_elder` target must be a removed elder of the same family: covered by domain/application tests for arbitrary non-elder target rejection and already-active elder target rejection, plus DB migration SQL guard coverage.

## Red Verification
- SEMANTIC_VERDICT: semantic-fail, superseded by red-fix and R2 pass.
- Report: `.tasks/TASK-FT010-001/TASK-FT010-001-S-RED-VERIFY-final-report-code-01.md`.
- Reason: `restore_elder` votes can target an arbitrary opaque character id while the council is incomplete; the domain does not prove that the target is the missing/removed elder of the same family or not already active.
- Fix evidence: `.tasks/TASK-FT010-001/TASK-FT010-001-S-RED-FIX-final-report-code-01.md`.

## Red Verification R2
- SEMANTIC_VERDICT: pass.
- Report: `.tasks/TASK-FT010-001/TASK-FT010-001-S-RED-VERIFY-R2-final-report-code-01.md`.
- Reason: repeat adversarial verification found the semantic-fail resolved: `restore_elder` targets must be same-family removed elders in domain/application code and the DB migration guard, with no new threshold, idempotency, event-payload or congress-scope issue found.

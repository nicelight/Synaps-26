---
description: Repeat adversarial semantic/security verification report after semantic-fix for TASK-FT009-001 Family Creation Domain.
status: final
---
# TASK-FT009-001 Red Verify R2 Report

## SEMANTIC_VERDICT
- pass

## Scope Checked
- Prior red report: `.tasks/TASK-FT009-001/TASK-FT009-001-S-RED-VERIFY-final-report-code-01.md`.
- Red-fix report: `.tasks/TASK-FT009-001/TASK-FT009-001-S-RED-FIX-final-report-code-01.md`.
- Specs/contracts: FT-009, EP-004, REQ-014/REQ-021, mutation contract, security/platform EventPayloadSpec, data model contract, state-machine baseline.
- Code/tests/migration: `family-foundation` domain/application/events, `0007_family_foundation`, family unit/integration/event tests and migration tests.

## Findings
- No semantic/security blocking findings remain for the requested R2 checks.

## Hostile Checks
- Actor boundary: `createFamilyCommand` rejects an actor outside the five founders with `FAMILY_ACTOR_NOT_FOUNDER`; covered by `tests/integration/family-foundation-application.test.mjs`.
- Current-attempt timing: `confirmedAt` must be valid, not future-dated, and no older than the current `30 sec` attempt window relative to `now`; stale/future confirmations are rejected even when location evidence is fresh; covered by `tests/unit/family-foundation-domain.test.mjs`.
- Location evidence: family creation still requires `verified_location`, exact-action authorization, freshness <= `10 sec`, accuracy <= `25 m`, clean state and pairwise distance <= `25 m`; `display_location` cannot authorize the action.
- Full-mesh/founder count: implementation remains aligned with normative FT-009/REQ-014: exactly five founders and all ten friendship edges.
- DB elder/member invariant: `family_elders` writes require an active `family_members` row for the same `family_id` and `character_id`; member update/delete cannot orphan an existing elder row.
- Event/privacy: `family.created` payload stays inside the `family.*` allowlist and excludes coordinates, raw verified-location proof and unrelated private/account data.
- Idempotency: operation key remains actor-scoped by `actorCharacterId:family.create:operation_id`; same intent replays and changed intent mismatches.
- Governance/congress scope: no governance vote, congress chat, admin, UI or cross-slice mutation scope was added.

## Residual Risks / Assumptions
- The DB elder/member check is verified by migration SQL/test surface and prior `db:verify` migration execution evidence, not by an R2 live negative insert test against PostgreSQL.
- Future leave/governance tasks should define how removed elders are represented before enabling elder leave flows, but this is downstream scope and does not invalidate the current active same-family elder constraint.

## Verification Evidence
- `npm run build && node --test "tests/unit/family-foundation-domain.test.mjs" "tests/integration/family-foundation-application.test.mjs" "tests/integration/contracts/events/family-events-contract.test.mjs" "tests/db/migrations.test.mjs"`: PASS, 20/20 tests.

## Conclusion
- The semantic-fix resolves the prior red-verification findings without introducing new event, idempotency, governance, privacy or cross-boundary scope issues in the reviewed surface.

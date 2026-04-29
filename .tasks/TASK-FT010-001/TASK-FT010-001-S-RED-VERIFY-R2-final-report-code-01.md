---
description: Repeat adversarial semantic/security verification report for TASK-FT010-001 after restore_elder semantic fix.
status: final
---
# TASK-FT010-001 Red Verification R2 Report

## SEMANTIC_VERDICT
- semantic-pass.

## Scope Checked
- Prior red report: `.tasks/TASK-FT010-001/TASK-FT010-001-S-RED-VERIFY-final-report-code-01.md`.
- Red-fix report: `.tasks/TASK-FT010-001/TASK-FT010-001-S-RED-FIX-final-report-code-01.md`.
- Specs/contracts: FT-010, EP-004, IMPL-FT-010, requirements REQ-015/REQ-021, mutation contract, data-model contract, security/platform EventPayloadSpec, state-machine baseline.
- Runtime surface read-only: `backend/src/slices/family-governance/**`, `backend/src/db/migrations/0008_family_governance.ts`, family-governance tests, migration smoke tests.

## Restore Elder Finding
- PASS: `restore_elder` creation now requires `targetCharacterId` to match a `familyElders` record with the same `familyId` and `state === "removed"` in `assertRemovedElderTarget`.
- PASS: already-active elders are not valid restore targets because the guard accepts only `state === "removed"`.
- PASS: arbitrary non-elder or unknown character ids are not valid restore targets because no same-family removed elder row exists.
- PASS: the DB migration aligns with the domain guard through `family_votes_restore_target_is_removed_elder`, which rejects persisted `restore_elder` vote rows unless `family_elders(family_id, character_id, state='removed')` exists.

## Other Semantic/Security Checks
- Thresholds remain aligned with FT-010: normal decisions and elder removal use `4 of 5`, member removal uses `3 of 5`, restoration uses unanimous remaining active elders while council is incomplete.
- Council blocking remains aligned: non-restoration decisions with incomplete council become `blocked`; restoration is allowed only when council is incomplete and at least one active elder remains.
- Idempotency remains actor/operation scoped and request-hash based for create-vote and cast-ballot commands; same payload replays and divergent payloads fail.
- Event payloads remain inside the approved `family.*` EventPayloadSpec; no raw location, auth/session, private account data, hidden admin notes, congress content or unrelated member data was found in vote event drafts.
- Congress/admin/UI/auth/session scope was not expanded by the fix.

## Residual Assumptions
- Domain/application callers must still supply truthful family member and elder read models from `family-foundation` owned state.
- Applying an approved restoration vote to mutate `family_elders` remains a future task; this verification covers vote creation/ballot semantics and persistence guards currently in scope.

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS (`unit` 84, `integration` 118, `e2e` 34, plus harness/smoke/db tests).
- `npm run db:verify`: PASS on configured PostgreSQL/PostGIS database.

## How This Could Still Be Wrong
- A future repository/API layer could bypass the domain command and insert vote rows only partially through SQL. The migration guard blocks the specific restored semantic gap, but future persistence should still route through application contracts and keep operation-log/outbox atomicity.
- A future restoration-application task must separately prove that an approved restore vote reactivates exactly the approved removed elder and does not mutate congress membership or unrelated family state.

## Counterproposal / Escalation
- No semantic/security counterproposal required for current scope.
- Proceed with downstream work only if future tasks preserve the same same-family removed-elder guard when applying approved restoration decisions.

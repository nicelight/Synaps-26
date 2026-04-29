---
description: Verification evidence for TASK-FT012-001.
status: final
---
# TASK-FT012-001 Verification

## Evidence
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`
- PASS: `npm run db:verify`
- PASS: targeted moderation/migration tests: `npm run build && node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/integration/moderation-presentation.test.mjs tests/integration/contracts/events/moderation-events-contract.test.mjs tests/e2e/moderation/moderation-ui.test.mjs tests/db/migrations.test.mjs`

## Notes
- Red-verification is intentionally left to the separate requested run.
- Break-glass UI and broad chat search were not implemented.

## Red Verification
- SEMANTIC_VERDICT: semantic-fail
- Evidence: `.tasks/TASK-FT012-001/TASK-FT012-001-S-RED-VERIFY-final-report-code-01.md`
- Reason: report-context grants can be created with arbitrary non-empty `conversation_ids` or `participant_ids` for an open/reviewing report without proving the scope is attached to the report case.

## Red-Fix Verification
- PASS: `npm run build && node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/db/migrations.test.mjs`
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`
- PASS: `npm run db:verify`
- Semantic-fail resolution evidence: arbitrary conversation ids and unrelated participant ids now raise `CASE_GRANT_SCOPE_OUT_OF_CASE`; valid attached report conversation scope is accepted; migration SQL includes `moderation_case_grants_validate_report_scope()` trigger guard.

## Red Verification R2
- SEMANTIC_VERDICT: pass
- Evidence: `.tasks/TASK-FT012-001/TASK-FT012-001-S-RED-VERIFY-R2-final-report-code-01.md`
- Gate: PASS `npm run build && node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/integration/moderation-presentation.test.mjs tests/integration/contracts/events/moderation-events-contract.test.mjs tests/e2e/moderation/moderation-ui.test.mjs tests/db/migrations.test.mjs`
- Reason: report-context grant scope is now bounded to report case evidence; arbitrary conversation ids and unrelated participant ids are rejected, valid attached conversation scope is allowed, and the DB trigger aligns with the domain/application guard.

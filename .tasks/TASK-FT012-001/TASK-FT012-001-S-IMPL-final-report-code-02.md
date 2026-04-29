---
description: Red-fix implementation report for TASK-FT012-001 report-context grant scope.
status: final
---
# TASK-FT012-001 Red-Fix Code Report

## Summary
- Fixed report-context grant creation so requested `conversation_ids` must match the report-attached conversation/type when present, and requested `participant_ids` must be limited to the reporter and target character.
- Added a `moderation_case_grants_validate_report_scope()` migration trigger to prevent direct DB writes from persisting overbroad report-context grants or TTL above `24 hours`.
- Added regression coverage for arbitrary conversation injection, unrelated participant injection and valid attached conversation scope.

## Verification
- PASS: `npm run build && node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/db/migrations.test.mjs`
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`
- PASS: `npm run db:verify`

## Semantic Result
- The red-verification semantic-fail is resolved for `TASK-FT012-001`: report-context grant scope is now derived from/validated against report case evidence and rejects overbroad non-case scope.

## Notes
- No commit was created.

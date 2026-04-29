---
description: Second adversarial security and semantic verification report for TASK-FT012-001 after report-context grant semantic fix.
status: final
---
# TASK-FT012-001 Red Verification R2 Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- The prior semantic-fail is resolved: report-context grant scope is now derived from and validated against report case evidence before grant persistence.

## Reviewed Surface
- Prior red report: `.tasks/TASK-FT012-001/TASK-FT012-001-S-RED-VERIFY-final-report-code-01.md`.
- Red-fix report: `.tasks/TASK-FT012-001/TASK-FT012-001-S-IMPL-final-report-code-02.md`.
- Specs/runbook: `.memory-bank/features/FT-012-moderation-and-safety.md`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/runbooks/moderation-case-access.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/api-contract.md`.
- Code/tests/migration: `backend/src/slices/moderation-and-safety/**`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/db/migrations/0010_moderation_and_safety.ts`, targeted moderation and migration tests.

## Findings
- No blocking findings.
- The implementation rejects arbitrary `conversation_ids`: non-empty conversation scope must equal `report.conversationId`, and `conversation_type` must match report evidence.
- The implementation rejects unrelated `participant_ids`: participant scope is limited to the report reporter and target character.
- Valid attached conversation scope is accepted when `conversation_id`, `conversation_type`, reporter and target participants match the report evidence.
- The DB trigger `moderation_case_grants_validate_report_scope()` aligns with the application/domain rule and also enforces open/reviewing report status plus `24h` max TTL for report-context grants.

## Cross-Boundary Impact
- Owning slice remains `moderation-and-safety`; no moderation business rule was moved to shared.
- RBAC remains deny-by-default for normal users: moderator/admin/super-admin session roles are required for report review and case grant creation.
- Broad chat search and break-glass UI remain unimplemented, preserving MVP privacy constraints.

## State/Data Consistency
- Report-context grants cannot be persisted with empty wildcard scope, arbitrary conversations, unrelated participants, closed/rejected report state or TTL above `24h` through the migration guard.
- The grant response and audit payload expose bounded scope metadata/counts, not raw chat bodies, exact location, auth/session payloads or unrelated participant account data.

## Operational Concerns
- Targeted build and tests passed: `npm run build && node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/integration/moderation-presentation.test.mjs tests/integration/contracts/events/moderation-events-contract.test.mjs tests/e2e/moderation/moderation-ui.test.mjs tests/db/migrations.test.mjs`.
- Existing non-blocking caveat remains: idempotency uses `JSON.stringify` as a payload fingerprint, so semantically equal object payloads with different key order may mismatch. This is not introduced by the red-fix and does not reopen the case-grant scope vulnerability.

## How This Could Still Be Wrong
- Future content retrieval must still revalidate an active grant against retention, redaction, caller permission and conversation ownership before returning messages. Current task only creates bounded grant records; it does not implement `/admin/chat-search` content retrieval.

## Counterproposal / Escalation
- No escalation required for `TASK-FT012-001` red-fix.
- For `TASK-FT012-003`, keep adversarial tests that verify grant-bound retrieval cannot widen scope beyond `conversation_ids`, `participant_ids`, retention window and active grant expiry.

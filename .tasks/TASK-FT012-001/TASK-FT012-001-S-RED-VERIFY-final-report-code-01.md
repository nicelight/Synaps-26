---
description: Adversarial security and semantic verification report for TASK-FT012-001.
status: final
---
# TASK-FT012-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail
- Root cause: report-context grant creation is disciplined at the surface level, but it does not prove that the requested grant scope belongs to the report case. A moderator with report-review permission can create an active grant over arbitrary `conversation_ids` or `participant_ids` for any open/reviewing report.

## Reviewed Surface
- Specs/contracts: `FT-012-moderation-and-safety.md`, `moderation-case-access.md`, `security-and-platform.md`, `api-contract.md`, `mutation-contract.md`, `data-model-contract.md`, `invariants.md`, `EP-005`, `IMPL-FT-012`.
- Protocols/artifacts: `.protocols/TASK-FT012-001/*`, `.tasks/TASK-FT012-001/*`, `.tasks/TASK-W0-010/*`.
- Code/tests: `backend/src/slices/moderation-and-safety/**`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/db/migrations/0010_moderation_and_safety.ts`, `frontend/src/features/moderation/**`, targeted moderation tests and migration tests.

## Findings
- High: overbroad case grants are possible. `createReportContextGrant` only checks report status, non-empty scope and time-window ordering; it never checks that `conversation_ids`, `participant_ids`, `conversation_type` or message window are derived from the reported conversation/message, the reporter's participated conversations, or the target conversation attached to the report. See `backend/src/slices/moderation-and-safety/domain/moderation.ts:136-175` and `backend/src/slices/moderation-and-safety/application/moderation-commands.ts:338-387`. This violates `moderation-case-access.md:39-45`, `moderation-case-access.md:75-82`, and `security-and-platform.md:38-51`.
- Medium: DB constraints protect basic report/block invariants, but `moderation_case_grants` does not encode report-scope linkage or TTL maximums beyond app code. Direct DB writes or future repository bugs could persist grants broader than the report case. See `backend/src/db/migrations/0010_moderation_and_safety.ts:36-53`.
- Medium: RBAC is correct only if the future HTTP adapter derives `SessionRbacContext` from the trusted server-side session. The current presentation surface accepts an injected actor object; no runtime code was found that lets a client submit roles directly, but this remains a critical integration assumption before wiring real routes. See `backend/src/platform/rbac/session-rbac.ts:22-49` and W0-010 session reports.
- Low: idempotency fingerprints use `JSON.stringify` rather than a canonical hash. It includes stable command intent and does not include mutable eligibility state, but semantically identical JSON with different key order can be treated as a mismatch. See `backend/src/slices/moderation-and-safety/application/moderation-commands.ts:497-499`.

## Checks That Passed
- User report/block/unblock actor/target confusion: reporter/blocker is taken from the authenticated character actor, not request body; self-report/self-block are rejected in domain and DB constraints.
- Broad chat search and break-glass UI were not implemented; frontend contract explicitly disables both.
- Outbox payloads for report/block exclude description, chat bodies, exact location and auth/session fields through allowlist/forbidden-field checks.
- Error envelopes keep `details: {}` and do not echo report description or private context.
- Targeted verification command passed: `npm run build && node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/integration/moderation-presentation.test.mjs tests/integration/contracts/events/moderation-events-contract.test.mjs tests/e2e/moderation/moderation-ui.test.mjs tests/db/migrations.test.mjs`.

## How This Could Still Be Wrong
- If `TASK-FT012-003` is explicitly intended to validate grant scopes before content retrieval and every content retrieval revalidates against report-scoped conversations/participants, the current foundation could be treated as incomplete rather than exploitable. The current implementation still persists grants that claim authorization without embedding enough proof or validation, so downstream code can easily trust a bad grant.

## Counterproposal / Escalation
- Do not promote case-context retrieval work on top of this grant model without a fix.
- Add a report-scope validation boundary before grant persistence: effective grant scope must be the intersection of open report, reporter-participated or report-attached conversation/message, allowed conversation type, retention window and actor permission.
- Persist enough bounded evidence for later retrieval validation, or require retrieval to recompute and verify grant scope against report/chat ownership before returning content.
- Add adversarial tests proving arbitrary whisper/glade/congress ids and unrelated participant ids cannot receive a report-context grant.

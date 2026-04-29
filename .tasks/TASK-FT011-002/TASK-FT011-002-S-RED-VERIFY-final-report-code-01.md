---
description: Adversarial semantic/security verification report for TASK-FT011-002.
status: final
---
# TASK-FT011-002 Red Verification Report

## SEMANTIC_VERDICT
- semantic-pass

## Scope Checked
- Owning slice: `congress-chat`.
- Contours: Admin, Moderator, User.
- Touched layers: infrastructure adapter, slice boundary export and security tests; no runtime route or persistence schema changed.
- Shared decision: no new shared abstraction; congress uses slice-owned adapters into the existing common `admin-geo-and-roles` admin search and `moderation-and-safety` case-grant foundations.

## Hostile Hypotheses
- Admin congress search might bypass the audited admin-only foundation: not found. Congress messages enter search only through `AdminChatSearchRepository`; `searchAdminChatMessages` still enforces `admin.chat.search`, reason allowlist, required query, retention, max matches/context and sanitized audit drafts.
- Moderator broad congress browsing might be accidentally enabled: not found. `admin.chat.search` remains admin-only; moderator search is denied with `ADMIN_ONLY`, while moderator congress content requires `readModerationContextMessages` with a concrete active report-context grant.
- Moderator case-grant congress context might become wildcard: not found. Retrieval requires matching `conversation_type`, concrete `conversation_id`, non-empty grant conversation scope, current actor/role, open/reviewing report, grant TTL and grant time window.
- Normal elder access could regress: not found. `readCongressMessages` still delegates to `visibleCongressMessages`/`assertCanAccessCongress`; active family member plus active elder status remains required.
- Prior replay/access-loss leak could regress: not found in changed surface. `sendCongressMessage` still re-checks current congress access before returning stored idempotent results, and the new operational adapter does not change send/read idempotency.
- Raw media/location/auth data could leak through congress operational access: not found. The congress adapter maps only text body/preview plus ids/timestamps/public nickname; admin and moderation DTO mappers omit `verifiedLocation`, `displayLocation`, `telegramInitData`, `sessionToken` and `mediaUrl` fields.
- Public route bypass could be introduced: not found. No new public congress route was added; the only relevant existing route surfaces are `/api/v1/admin/chat-search` and `/api/v1/admin/reports/{report_id}/context-chats/{grant_id}/messages`.

## Evidence
- Reviewed specs/contracts/runbook: `FT-011`, `FT-012`, `FT-013`, `REQ-016`, `REQ-026`, `REQ-027`, `security-and-platform`, `api-contract`, `moderation-case-access`, `invariants`.
- Reviewed dependency red reports: `TASK-FT013-004`, `TASK-FT012-001`, `TASK-FT012-002`, `TASK-FT012-003`, `TASK-FT011-001`.
- Reviewed changed code/tests: `backend/src/slices/congress-chat/infrastructure/congress-operational-access-adapter.ts`, `backend/src/slices/congress-chat/index.ts`, `tests/security/congress-access.test.mjs`.
- Reviewed common foundations: `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts`, `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts`, `backend/src/platform/rbac/session-rbac.ts`.
- PASS: `npm run build`.
- PASS: `node --test "tests/security/congress-access.test.mjs" "tests/security/chat-search.test.mjs" "tests/security/moderation-access.test.mjs"`.

## Residual Risks
- Operational access is still adapter/in-memory probable-working-state, not durable DB-backed congress search indexing. Future persistence must preserve the same admin audit, retention, redaction and case-grant constraints.
- The congress security test directly calls `readModerationContextMessages` for congress case context; route-level audit fail-closed behavior is covered by the shared moderation tests, not repeated in a congress-specific HTTP handler test.

## How This Could Still Be Wrong
- A future composition layer could wire congress records into admin search without using `handleAdminChatSearchRequest` or an equivalent mandatory audit commit; that would violate the foundation but is not introduced here.
- A future DB-backed adapter could include media/location/auth columns unless it preserves the reviewed adapter DTO contract and common redaction boundary.

## Counterproposal / Escalation
- No blocker. For the future durable congress search adapter, add persistence-level tests for retention, audit commit before content response, forbidden field redaction and moderator denial through the real route wiring.

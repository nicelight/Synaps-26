---
description: Adversarial semantic verification report for TASK-FT013-004.
status: active
---
# Red Verification Report

## SEMANTIC_VERDICT
- pass

## Scope Checked
- Owning slice: `admin-geo-and-roles`.
- Owning contour: Admin contour; moderator contour remains case-grant-only.
- Touched layers reviewed: application, presentation handler, frontend-admin adapter, security tests and task/spec docs.
- Shared extraction: not justified; local adapter contract is consistent with absent durable chat search persistence.

## Hostile Hypotheses
- Broad moderator browsing could be accidentally enabled: not found. `admin.chat.search` requires `admin` or `super_admin`; moderator receives `ADMIN_ONLY`, while existing report/case-grant retrieval remains separate and scoped.
- Audit could be optional or contain search/content secrets: not found at the HTTP boundary. `handleAdminChatSearchRequest` commits audit before returning content and fails closed on audit failure. Audit payload excludes raw `q`, `query_hash`, message bodies, excerpts and media content.
- Search could leak sensitive fields: not found. Response DTO excludes verified/display location, Telegram auth/session fields and raw media URLs; expired media returns metadata only.
- Query constraints could be underspecified or bypassed: not found. Reason allowlist, non-empty query, case-insensitive text matching, max `20` matches and `10` before/after context are enforced.
- Frontend could trust client role or add bearer/token fallback: not found. `frontend-admin/src/features/chat-search/index.ts` only exposes route/query types and a summary helper; no role trust, `localStorage`, `sessionStorage`, `Authorization` or token fallback appears in frontend-admin source.

## Evidence
- Reviewed normative specs: `FT-013`, `FT-005`, `FT-006`, `FT-011`, `security-and-platform`, `moderation-case-access`, task plan/progress/verification/handoff and implementation reports.
- Reviewed code: `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts`, `frontend-admin/src/features/chat-search/index.ts`.
- Reviewed tests: `tests/security/chat-search.test.mjs`, `tests/security/moderation-access.test.mjs`.
- Focused gate: `npm run build && node --test "tests/security/chat-search.test.mjs"` PASS.

## Residual Risks
- This is an in-memory/adapter foundation, not a durable DB-backed search index. Future persistence work must preserve the same retention, audit and redaction contract.
- The application function returns content plus audit drafts; the HTTP handler enforces audit-before-return. Future callers must not bypass the handler without an equivalent audit commit boundary.

## Conclusion
- No disciplined-but-wrong implementation or missing critical security test was found for the requested scope.

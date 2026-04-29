---
description: Adversarial security verification report for TASK-FT005-004.
status: final
---
# TASK-FT005-004 Red Verification Report

## SEMANTIC_VERDICT
- SEMANTIC_VERDICT: semantic-pass

## Scope Checked
- Owning slice: `glade-chat`.
- Owning contour: Admin contour for broad search; Moderator contour remains report/case-grant-only.
- Touched layers reviewed: `glade-chat/infrastructure`, existing `admin-geo-and-roles` admin search foundation, existing `moderation-and-safety` case-grant retrieval, security tests and task/protocol artifacts.
- Shared extraction: not justified and not introduced; the glade adapter stays local and implements existing cross-slice contracts.

## Hostile Findings
- No blocking semantic/security findings found.
- Admin broad glade search uses the common `searchAdminChatMessages` foundation: admin-only RBAC, allowlisted reason, required non-empty query, case-insensitive search, max `20` matches, `10` before/after context, retention filtering, redaction and safe audit metadata are inherited rather than reimplemented locally.
- Moderator broad glade search remains denied through `admin.chat.search` permission requiring `admin`/`super_admin`; moderator gets `ADMIN_ONLY` and no broad search audit/content path is opened.
- Case-grant glade retrieval remains bounded by `readModerationContextMessages`: active report, actor account, current role, grant TTL, concrete `conversation_type`, concrete `conversation_id`, grant conversation scope and grant time window are revalidated before returning messages.
- Glade media TTL/raw URL redaction is preserved: the glade adapter does not map raw media URLs, media bodies or URL-like previews; expired media returns metadata/expired marker without `media_url` or preview content in the reviewed DTO path.
- No expired preview leak, raw location leak or auth/session leak was found: the adapter maps only message ids, conversation ids, author character/public nickname, text body for text messages, media type/expiry and timestamps; `verified_location`, `display_location`, Telegram init data and session tokens are not forwarded.
- No alternate bypass route was found in the reviewed code search: glade adapter exports are reachable only as repositories/adapters for the existing admin search and moderation context functions; no separate glade search endpoint or moderator direct lookup was added.

## Evidence
- Specs/reports reviewed: `FT-005`, `FT-012`, `FT-013`, `security-and-platform`, `moderation-case-access`, `TASK-FT013-004` red report, `TASK-FT012-001` R2 report, `TASK-FT012-003` implementation/R2 reports and `TASK-FT005-002` R2 report.
- Code reviewed: `backend/src/slices/glade-chat/infrastructure/glade-admin-search-adapter.ts`, `backend/src/slices/glade-chat/index.ts`, `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts`, `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts`, `backend/src/platform/rbac/session-rbac.ts`.
- Tests reviewed: `tests/security/chat-search.test.mjs`, adjacent `tests/security/moderation-access.test.mjs` search surface.
- PASS: `npm run build && node --test "tests/security/chat-search.test.mjs"`.

## Residual Risks
- This remains an adapter/in-memory foundation. Future durable glade persistence or search indexing must preserve the same field mapping, retention, redaction and audit-before-return contract.
- Audit durability still depends on production `commitAuditEvents` wiring for the common admin/moderation HTTP handlers; this task did not introduce or change the audit storage layer.

## How This Could Still Be Wrong
- A future caller could invoke `searchAdminChatMessages` or `readModerationContextMessages` outside the reviewed HTTP/audit composition and return content before durable audit commit. That is not introduced by the glade adapter, but future integration tests should pin the concrete production wiring.

## Counterproposal / Escalation
- No escalation required for `TASK-FT005-004`.
- Keep downstream glade persistence/index work constrained to the reviewed adapter contract and add persistence-level tests when real storage is introduced.

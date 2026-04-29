---
description: Fresh-context repeat security/privacy review after TASK-MB-REVIEW-FIX-W0 and FT endpoint target cleanup.
status: final
task_id: TASK-MB-REVIEW
stage_id: S-04-W0-R2
---
# TASK-MB-REVIEW S-04-W0-R2 Security/Privacy Review

## Scope
- Reviewed: `AGENTS.md`, prior S-04-W0 report, `TASK-MB-REVIEW-FIX-W0` report, `doc/EndpointMap.md`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/runbooks/moderation-case-access.md`, `.memory-bank/features/FT-005-glade-chat.md`, `.memory-bank/features/FT-012-moderation-and-safety.md`, `.memory-bank/features/FT-013-admin-geo-and-roles.md`, backlog wave files and relevant FT implementation plans.
- Focus: confirm whether the prior P1 broad staff/private chat access endpoint shapes were fixed, and whether the Telegram WebView auth/session cookie blocker remains correctly modeled.
- Runtime code review was not in scope; this is a specification/backlog security/privacy review.

## Findings
- No blocking findings found in the reviewed normative specs and backlog.

## Verification
- Prior P1 endpoint drift is fixed in the current endpoint map: `GET /whispers/{whisper_id}/messages?cursor` is now `participant` only, and the normal endpoint explicitly says staff access requires active case grant or break-glass scope through section 12.
- Prior P1 endpoint drift is fixed for congress: `GET /families/{family_id}/congress/messages?cursor` is now `active family member` only, and staff access is constrained to bounded case grant, compliance/export or break-glass scope.
- Broad `/admin/chat-search?q=...` is no longer a normal endpoint shape. The current target is `/admin/chat-search/cases/{case_id}?grant_id&reason_code&conversation_type&conversation_id&participant_id&from&to&q` with `role_admin/super_admin with active grant`, plus explicit prose that unscoped free-text search remains blocked.
- FT endpoint targets are synchronized: FT-005, FT-012 and FT-013 now point to `/admin/chat-search/cases/{case_id}?grant_id&...` and require the security/platform scope, retention, redaction and audit rules.
- Backlog security posture is consistent: `TASK-FT006-003`, `TASK-FT011-002`, `TASK-FT012-003`, `TASK-FT013-004` require case grants/security tests where sensitive chat access is involved; broad search remains blocked by contract/runbook language.
- Auth/session blocker remains correctly modeled: `TASK-W0-010` is `blocked` as the cookie round-trip evidence gate, `TASK-FT001-001` is `blocked` and depends on `TASK-W0-010`, and `backlog.md` explicitly keeps `TASK-FT001-001` blocked until HTTP-only cookie evidence is recorded or a replacement ADR is approved.
- Security contract and ADR-004 remain aligned: HTTP-only `Secure` cookie is the MVP path; `localStorage`, JavaScript-readable cookie and `sessionStorage` bearer fallback are not approved without a replacement ADR.

## Residual Risks
- Historical `.tasks/` and `.protocols/` reports still contain the old broad endpoint wording as review history. This is acceptable because current `doc/EndpointMap.md`, feature specs, security contract, runbook and backlog are the normative implementation inputs.
- Runtime tasks must still enforce the scoped access model with tests; this review only confirms docs/backlog readiness after the fix pass.

## Verdict
- VERDICT: APPROVE

---
description: Fresh-context security/privacy review after W0 autonomous wave.
status: final
task_id: TASK-MB-REVIEW
stage_id: S-04-W0
---
# TASK-MB-REVIEW S-04-W0 Security/Privacy Review

## Scope
- Reviewed: `AGENTS.md`, `.tasks/TASK-MB-REVIEW/REQUEST.md`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/runbooks/*`, `.memory-bank/adrs/*`, `.memory-bank/features/*`, `doc/EndpointMap.md`, `doc/ARCHITECTURE.md`, W0 task reports.
- Focus: auth/session, map provider, admin chat access, notifications, `EventPayloadSpec`, exact location, private chat access and privacy blockers before runtime tasks.
- Runtime code review was not in scope; this is a specification and readiness security/privacy review.

## Findings

### P1: EndpointMap still exposes overly broad staff/private chat access shapes
- Evidence: `doc/EndpointMap.md:393` defines `GET /whispers/{whisper_id}/messages?cursor` as `participant/moderator` access without requiring a case grant, report id, bounded scope, expiry or audit precondition.
- Evidence: `doc/EndpointMap.md:555` defines `GET /families/{family_id}/congress/messages?cursor` as `family member/admin` access without case/compliance/break-glass scoping.
- Evidence: `doc/EndpointMap.md:602` still lists `GET /admin/chat-search?q=...` as an admin query, which reads like broad free-text search.
- Conflict: `.memory-bank/contracts/security-and-platform.md:37-51` and `.memory-bank/runbooks/moderation-case-access.md:63-72` require private chat bodies to be participant-only by default and staff access to be case-bound, compliance/export scoped or break-glass scoped. Direct moderator lookup of arbitrary whisper ids and broad chat search are explicitly disallowed.
- Risk: Runtime implementers use `doc/EndpointMap.md` as an API source and may implement broad moderator/admin access even though the security contract narrowed the policy. This is a privacy blocker before chat/admin runtime tasks.
- Required fix: Update `doc/EndpointMap.md` endpoint rows and DTO notes so sensitive staff access is case-scoped by shape, not only by external contract prose. At minimum, replace `participant/moderator` and `family member/admin` with participant/member-only for normal endpoints, add separate case-grant operational endpoints or required `case_id/report_id/grant_id` constraints, and change `/admin/chat-search?q=...` to a case-scoped form with grant, reason, target scope and bounded time window.

### P1: Auth/session runtime task remains blocked by WebView cookie feasibility gate
- Evidence: `TASK-W0-004` accepted the cookie-first ADR and blocks `localStorage`/JS-readable token storage, but the W0 reports provide ADR acceptance, not target Telegram WebView cookie round-trip evidence.
- Evidence: `.memory-bank/contracts/security-and-platform.md:19` and `.memory-bank/adrs/ADR-004-telegram-webview-session.md:34` require implementation to stop for a replacement ADR if HTTP-only Secure cookies cannot be used reliably.
- Evidence: `.memory-bank/tasks/backlog.md:125-135` keeps `TASK-FT001-001 — Telegram Auth And Session` at `Status: blocked`.
- Risk: This is correctly blocked in backlog, but it is still a runtime blocker for auth/session. Starting `/auth/telegram` implementation before manual/prototype cookie evidence or a replacement ADR would risk unsafe token storage fallback.
- Required fix: Keep `TASK-FT001-001` blocked until a deployment/WebView-equivalent cookie round-trip check is recorded, or approve a replacement ADR with full threat model and tests.

## Checks Passed
- Map provider: `ADR-005` keeps MapLibre/provider responsibilities rendering-only and forbids provider influence over domain geo, privacy redaction or exact-action authorization.
- Exact location: `security-and-platform.md`, `ADR-003`, `FT-002`, `FT-009` and `ARCHITECTURE.md` consistently separate `display_location` from `verified_location`; normal map/SSE responses must not expose other users' raw exact coordinates.
- Notifications: `FT-015` and the security contract limit MVP notifications to `service_moderation` and explicit `critical_social` triggers, with safe payloads, recipient bounds, rate limits and opt-out behavior.
- Event payloads: W0 added initial `EventPayloadSpec` groups, global forbidden fields, deny-by-default topic authorization and mutation readiness requirements. Event-producing tasks must name a spec row and add contract tests.
- Admin chat access policy: the security contract/runbook now has the right deny-by-default policy, retention, redaction, audit, grants and break-glass model. The blocker is the stale/broad `EndpointMap` endpoint shape, not the security policy itself.

## Required Fix List Before Runtime Chat/Admin/Auth Tasks
- Align `doc/EndpointMap.md` with the case-grant model for whisper, congress and admin chat search access.
- Keep all private chat/admin search tasks blocked until endpoint shapes, request DTO inputs and tests require grant scope, retention, redaction and audit.
- Keep Telegram auth/session runtime blocked until cookie feasibility evidence or replacement ADR exists.

## Verdict
- VERDICT: REJECT

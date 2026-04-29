---
description: Runbook for case-bound moderation and approved admin access to chat/whisper/report context.
status: active
---
# Moderation Case Access Runbook

## Purpose
- Define the only approved MVP path for moderator/admin access to private or semi-private chat content.
- Preserve the privacy default from [.memory-bank/contracts/security-and-platform.md](../contracts/security-and-platform.md): no broad staff browsing and no full-history search without a bounded case grant.

## Triggers
- Moderator needs chat, whisper or report context for an open report.
- Super admin needs a bounded compliance/export search for safety, legal or abuse investigation.
- Super admin needs break-glass access for imminent safety or platform-integrity risk.

## Non-Triggers
- Curiosity, quality review, product analytics or debugging without a named case.
- Searching all retained messages by free text without a case/report scope.
- Inspecting a whisper by arbitrary `whisper_id` without a grant.

## Required Record
- report/case id
- actor account id and role
- reason code
- conversation type allowlist
- target conversation ids, participant ids or message ids
- allowed message time window and retention class
- expiry time
- redaction profile
- audit event id

## Grant Types
| Grant type | Allowed actor | Max TTL | Allowed scope |
|---|---|---:|---|
| Report context | moderator report reviewer, admin | `24 hours` and not beyond report resolution plus `24 hours` | conversations where reporter participates, reported message/conversation, or target conversation attached to report |
| Compliance/export case | super admin or role admin with explicit permission | `7 days` | named safety/legal/abuse case with bounded conversation ids, participants, search text or message ids |
| Break-glass | super admin | `4 hours` | minimal bounded target scope for imminent risk |

## Scope Rules
- Empty target scope is invalid and MUST NOT mean wildcard.
- Scope must be minimized to the case: conversation ids first, then participant ids, then time window.
- Time windows must not exceed retained data: glade/district/congress text `365 days`, whisper text `90 days`, media body `5 minutes`.
- User-visible deletion does not erase audit obligations, but deleted/hidden content is retrievable only during retention or active hold and only inside the grant.
- Case grants can place a moderation/legal hold. Holds must name owner, reason, expiry/review date and affected records.

## Redaction Rules
- Allowed message view fields: message id, conversation id/type, timestamp, author character id, author public nickname, text excerpt/body when grant allows it, and safe case metadata.
- Forbidden fields: raw `verified_location`, raw Telegram auth/init data, session tokens, provider secrets, unrelated account data, unrelated private chats and internal moderation notes outside the case.
- Expired media body/URL is never returned; show only media type, expired marker and timestamp if relevant.
- Location-linked context must use display-location or decision outcomes only unless an exact-location staff grant separately exists.

## Procedure
1. Confirm the actor role and requested grant type.
2. Confirm the report/case is open or that break-glass criteria are met.
3. Create a grant with reason code, scope, time window, expiry and redaction profile.
4. Write an audit event before content retrieval or in the same transaction as the grant.
5. Retrieve only content inside the effective grant scope, retention period and caller permission.
6. Write a content-view/search audit event with grant id, filters, result count and trace id.
7. Close or expire the grant when the case is resolved or TTL elapses.
8. For break-glass, record second super-admin review within `24 hours`.

## Rules
- Deny access without open case or break-glass record.
- Do not expose raw exact location or unrelated private chats.
- Every access creates audit event before or in the same transaction as content retrieval record.
- Break-glass cases require super-admin review after use.
- Realtime or outbox-adapted staff delivery of glade content must use a distinct case-scoped admin topic with `case_id`, `grant_id`, actor role, scope and expiry evidence; normal `glade:{chat_id}` topics are only for participants or normal visibility rules.

## `/admin/chat-search` Decision
- Broad `/admin/chat-search?q=...` across all retained chat history remains blocked for MVP.
- A case-scoped `/admin/chat-search` may be implemented only if it requires `case_id` or `report_id`, validates grant scope, applies retention and redaction, and audits every query/view.
- Moderator report search can only search conversations tied to the report context grant.
- Compliance/export search requires super-admin or explicitly delegated role-admin permission and cannot be reused as normal moderation browsing.

## Implemented MVP Surface
- `TASK-FT012-003` implements report-context message retrieval for `GET /admin/reports/{report_id}/context-chats/{grant_id}/messages` at the application/presentation boundary.
- The endpoint is limited to a concrete `conversation_type` and `conversation_id` already present in an active `moderation_case_grants` report-context grant.
- Retrieval revalidates actor account, current role, report status, grant TTL, conversation scope and grant time window before returning safe message DTOs.
- Broad `/admin/chat-search` and participant-only wildcard retrieval remain unimplemented and blocked by this runbook.

## Verification Checklist
- Grant cannot be created without actor, role, reason, case/report id, target scope, time window and expiry.
- Moderator cannot inspect whisper content by arbitrary `whisper_id`.
- Broad search without case/report scope is rejected.
- Expired media body/URL is not returned.
- Result DTO excludes raw exact location and Telegram auth data.
- Audit events exist for grant creation, query execution, content view/export and break-glass review.
- Retention expiration and active hold are evaluated before returning content.

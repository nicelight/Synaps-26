---
description: Adversarial security and semantic verification report for TASK-FT012-003.
status: final
---
# TASK-FT012-003 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail
- Root cause: report-context retrieval is mostly grant-bound, but the endpoint-level implementation does not preserve the mandatory audit evidence path. The application returns an audit draft only after content retrieval, and the presentation handler drops it before returning the HTTP result.

## Reviewed Surface
- Specs/contracts: `FT-012-moderation-and-safety.md`, `EP-005-operations-realtime-extensions.md`, `moderation-case-access.md`, `security-and-platform.md`, `api-contract.md`, `data-model-contract.md`, `mutation-contract.md`, `invariants.md`, `backlog-w3.md`.
- Prior red reports: `TASK-FT012-001` initial fail plus R2 pass, `TASK-FT012-002` pass.
- Protocols/artifacts: `.protocols/TASK-FT012-003/*`, `.tasks/TASK-FT012-003/TASK-FT012-003-S-IMPL-final-report-code-01.md`.
- Code/tests: `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts`, `tests/security/moderation-access.test.mjs`, related moderation domain/command/audit code and migration safeguards.

## Findings
- High: endpoint route bypasses the audit guard. `readModerationContextMessages` returns `auditEventDrafts` at `moderation-context-query.ts:128-144`, but `handleReadReportContextMessagesRequest` returns only `result.response` at `moderation-routes.ts:171-184`. A real route call can therefore retrieve private/semi-private chat context without any audit artifact being propagated to persistence or caller orchestration. This violates `moderation-case-access.md:52-59`, `moderation-case-access.md:62-65`, `security-and-platform.md:42-51`, and `invariants.md:20`.
- High: content is read before audit is created. The adapter is invoked at `moderation-context-query.ts:107-113`, DTO filtering/mapping happens at `moderation-context-query.ts:114-117`, and only then is `moderation.context_viewed` constructed at `moderation-context-query.ts:128-144`. The runbook requires an audit event before content retrieval or in the same transaction as the grant/access record; the current query has no transaction/persistence boundary and cannot guarantee audit-on-read if adapter retrieval succeeds and later caller handling fails.
- Medium: expired media redaction can still leak adapter-provided preview text. `safeMessageDto` correctly omits `body` and `mediaUrl` for media, but always returns `preview_text: message.previewText ?? safePreview(message.body ?? null)` at `moderation-context-query.ts:216-218`. For expired media, the runbook permits only media type, expired marker and timestamp metadata; an adapter preview containing a URL, caption/body, or unsafe generated excerpt would be exposed. Tests cover `media_url` absence but not unsafe `previewText` for expired media.

## Hostile Checks That Passed
- Actor/role/report status/expiry are enforced by application guard: `requirePermission`, actor-account match, role still present, open/reviewing report status and expired grant denial are present.
- Conversation lookup is not broad: retrieval requires a concrete `conversation_type` and `conversation_id`, and checks the conversation id is included in `grant.conversationIds`.
- Empty conversation scope is not treated as wildcard for message retrieval; participant-only grants are denied by `grant.conversationIds.length === 0`.
- Prior `TASK-FT012-001` R2 safeguards still bound grant creation/persistence to report evidence and DB TTL max.
- Stable error envelopes keep `details: {}` and do not echo private chat ids beyond caller-supplied request context.

## Cross-Boundary Impact
- Owning slice remains `moderation-and-safety`; no new shared abstraction was added.
- The semantic break is at the application/presentation boundary: presentation loses the application audit draft and therefore weakens the operational safety contract for staff context access.

## State/Data Consistency Concerns
- Retrieval relies on active grant state and prior grant validation, but audit state is not durable from the endpoint path.
- No DB migration change was made for access-view audit persistence; the current code produces an in-memory draft only.

## Operational Concerns
- Existing tests prove application-level audit draft shape, but they do not test the HTTP handler preserving/writing audit.
- Existing tests do not cover expired media with unsafe `previewText`.

## How This Could Still Be Wrong
- If a higher-level HTTP composition layer outside the reviewed code always calls `readModerationContextMessages` directly and persists `auditEventDrafts` before returning a response, the route handler would be dead metadata rather than exploitable. No such layer was found in the changed surface, and the task explicitly added the presentation handler as part of the runtime boundary.
- If all real adapters guarantee `previewText` is null for media or already redacted, the media preview issue becomes a missing contract/test rather than a current leak. The adapter interface does not encode that guarantee.

## Counterproposal / Escalation
- Do not mark `TASK-FT012-003` semantically complete until endpoint-level audit is enforced.
- Make the presentation/use-case boundary return or persist audit in the same access path, or require an injected audit writer and fail closed if audit writing fails before returning content.
- Move audit creation before adapter content retrieval where possible, or wrap retrieval and audit write in a single reliable application transaction/operation record.
- Redact `preview_text` for expired media unless an explicit safe media-caption field is approved and tested.
- Add adversarial tests for route-level audit propagation/fail-closed behavior and expired-media preview leakage.

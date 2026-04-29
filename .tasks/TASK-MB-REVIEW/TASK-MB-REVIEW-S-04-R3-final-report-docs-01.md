# TASK-MB-REVIEW S-04-R3 Security/Platform Final Re-Review

## Scope

Fresh-context final re-review after latest fixes.

Focus areas requested:
- retention matrix
- outbox/SSE payload allowlist and topic authorization
- Telegram session lifecycle/token transport
- RBAC
- moderation access

Reviewed sources:
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/contracts/index.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/runbooks/moderation-case-access.md`
- `.memory-bank/runbooks/secret-rotation.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/features/FT-016-realtime-sse.md`
- `doc/ARCHITECTURE.md`
- previous S-04/S-04-R2 reports for regression comparison

## Positive Fixes Confirmed

- `.memory-bank/contracts/security-and-platform.md:41-56` now has an explicit retention/deletion table and separates user-visible deletion, moderation hold, legal/admin hold and physical deletion/anonymization.
- `.memory-bank/contracts/security-and-platform.md:65-89` now has outbox/SSE rules, an initial event payload allowlist and topic authorization rules.
- `.memory-bank/contracts/security-and-platform.md:11-20` now covers Telegram `initData` validation, raw payload non-retention, session binding, protected secret source, token transport guardrail and a `localStorage` prohibition by default.
- `.memory-bank/contracts/security-and-platform.md:35-39` now defines deny-by-default RBAC, minimum permission groups, audit requirements and prevents moderators from granting elevated roles.
- `.memory-bank/contracts/security-and-platform.md:29-33` plus `.memory-bank/runbooks/moderation-case-access.md:10-23` now define case-bound or break-glass moderation access with required grant fields and audit requirements.
- `doc/ARCHITECTURE.md:69-75` routes sensitive API/SSE/outbox/audit/log payload handling to the security/platform contract, so the contract is now correctly positioned as the normative security boundary.

## Findings

### P1: Retention matrix still contains implementation-blocking placeholders for sensitive durable data

Evidence:
- `.memory-bank/requirements.md:43` requires the security/platform contract to define retention before implementation.
- `.memory-bank/contracts/security-and-platform.md:47-48` says glade/district/congress text and whisper text are retained as product history `until detailed policy`.
- `.memory-bank/contracts/security-and-platform.md:49-53` leaves reports/context grants, blocks, audit events, operation logs and outbox events at non-duration phrases such as `plus audit`, `defined by ops`, `plus audit need` and `operational retry window`.
- `.memory-bank/contracts/security-and-platform.md:55` explicitly says physical deletion/anonymization timing for text, reports, audit, operation logs and outbox must still be finalized before implementing the owning storage tables.

Risk:
The matrix is materially better than R2, but it is not yet an implementable retention contract for the highest-risk durable classes. A storage-task agent still cannot know concrete TTL/anonymization behavior for chat text, whispers, reports, audit payloads, operation logs or outbox rows without inventing policy.

Required fix:
- Replace the remaining placeholder retention phrases with concrete MVP durations or explicit `blocked until TASK/ADR` gates for each owning storage table.
- Define physical deletion/anonymization timing for chat text, whisper text, reports/context grants, audit events, operation logs and outbox events before marking those storage tasks ready.

### P1: Telegram session lifecycle and token transport remain deferred, not specified

Evidence:
- `.memory-bank/contracts/security-and-platform.md:18` allows either HTTP-only secure cookie or an equivalent Telegram WebView-safe bearer/session mechanism, but says the actual choice is selected by implementation ADR before code.
- `.memory-bank/contracts/security-and-platform.md:19` says session TTL, refresh/rotation behavior and logout invalidation must be specified with the auth implementation task.
- `.memory-bank/contracts/security-and-platform.md:20` correctly blocks `localStorage` unless a security ADR accepts the risk, but does not define the default storage/CSRF/revocation model.
- `.memory-bank/features/FT-001-account-and-character-onboarding.md:13` requires Telegram authentication and session issuance.

Risk:
The contract now prevents the worst token-storage mistake, but secure implementation still lacks concrete session TTL, refresh/rotation, revocation/logout, role-change invalidation, CSRF posture for cookie sessions, and final transport choice. This is still a security contract gap for `/auth/telegram` implementation readiness.

Required fix:
- Add a concrete MVP session policy to the contract or a linked ADR before FT-001 auth implementation: transport choice, TTL, refresh/rotation, logout invalidation, server-side revocation conditions, CSRF stance and token storage rules.

### P2: Outbox/SSE allowlist and topic authorization are directionally sufficient, but still too coarse for direct endpoint/task execution

Evidence:
- `.memory-bank/contracts/security-and-platform.md:66-69` requires event payloads to be allowlisted per event type before implementation.
- `.memory-bank/contracts/security-and-platform.md:71-84` provides an initial allowlist by event group, not exact event type/schema.
- `.memory-bank/contracts/security-and-platform.md:85-89` defines authenticated sessions, own-character/viewport/chat/family/report/case-grant topic authorization, viewport constraints and no unauthorized replay.

Risk:
This is acceptable as a high-level contract, but not enough for an implementation task that builds a specific outbox event or `SseEventEnvelope`. Exact event schemas and per-topic checks still need to be completed in FT-016 or per-slice contracts before code.

Required fix:
- Keep FT-016 and event-producing tasks blocked until per-event schemas are added for the event types they emit or stream.
- Ensure each schema states whether message body, report description, display coordinates, verified coordinates and admin-only fields are forbidden or allowed.

## Non-Blocking Observations

- RBAC is now acceptable at contract level for Memory Bank approval if endpoint-level permission matrices are added before each admin/moderation endpoint implementation.
- Moderation access is now acceptable at contract/runbook level: arbitrary whisper lookup is constrained by case grant or break-glass, and required access record fields are present.
- Secret handling and rotation are now acceptable at contract/runbook level for Telegram bot token and webhook secret handling.
- Location privacy is improved enough at platform-contract level because exact `verified_location` exposure is denied to normal users and display precision is explicitly gated before map endpoint implementation.

## Blocking Fix List

Before approving implementation-ready status for affected security-sensitive tasks:

1. Finalize concrete retention/deletion/anonymization durations for chat text, whisper text, reports/context grants, audit events, operation logs and outbox events, or explicitly keep their storage tasks blocked.
2. Finalize Telegram session policy: transport choice, TTL, refresh/rotation, revocation/logout, role-change invalidation and CSRF/token storage stance.
3. Add per-event outbox/SSE schemas before implementing concrete event producers or FT-016 streaming.

## VERDICT: REJECT

The latest fixes resolve the previous broad RBAC, moderation access, secret handling and high-level outbox/SSE topic authorization gaps. The remaining blockers are narrower but still material: retention and Telegram session lifecycle are still deferred in the normative contract, and event allowlists remain group-level rather than implementation-ready per-event schemas.

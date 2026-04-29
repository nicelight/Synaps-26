# TASK-MB-REVIEW S-04-AUTO-R2 Security/Privacy Review

## Scope
- Task: fresh-context repeat security review after autonomous fix pass.
- Prior report reviewed: `.tasks/TASK-MB-REVIEW/TASK-MB-REVIEW-S-04-AUTO-R1-final-report-docs-01.md`.
- Primary documents reviewed: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/features/FT-001-account-and-character-onboarding.md`, `.memory-bank/features/FT-002-map-presence.md`, `.memory-bank/features/FT-012-moderation-and-safety.md`, `.memory-bank/features/FT-013-admin-geo-and-roles.md`, `.memory-bank/features/FT-016-realtime-sse.md`, `.memory-bank/spec-backlog.md`, `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`.
- Review question: do the prior S-04-AUTO-R1 P1 blockers still block `/prd-to-tasks --all`, or are remaining implementation-specific decisions clearly expressible as dependency/blocked tasks?

## Decision Standard
- P0/P1 blocker remains if current specs still allow autonomous task generation to create `ready` implementation work that could leak sensitive auth/session data, exact location, private chat/whisper content, staff-only context, or broad outbox/SSE payloads.
- Open implementation details are acceptable for `/prd-to-tasks --all` only if specs explicitly force dependency tasks, blocked status, ADR/research gates, or per-event payload specs before implementation.

## Findings

### Prior P1: display-location precision/redaction
Status: closed for `/prd-to-tasks --all`.

Evidence:
- `.memory-bank/contracts/security-and-platform.md` now defines a concrete MVP privacy policy: normal map responses expose only `display_location`, raw `verified_location` is not exposed to normal users, other-character `display_location` is privacy-safed no finer than `50 m`, never better than accepted report accuracy, and exact staff views require case grant or break-glass.
- `.memory-bank/features/FT-002-map-presence.md` now makes this a feature acceptance criterion and explicitly applies the same redacted display-location policy to premium/moderator/admin visibility of invisible characters unless a case-bound staff grant permits a more sensitive view.
- `doc/ARCHITECTURE.md` still lists exact visible geolocation as an open architecture decision, but it also points affected implementation to the stricter security/platform contract. The current contract is specific enough for task generation and for marking any expanded exact-location view as blocked by a later privacy/product decision.

Residual risk:
- `doc/ARCHITECTURE.md` open-decision table should eventually be reconciled to avoid stale wording, but this is not a blocker for `/prd-to-tasks --all` because the stricter contract and FT-002 criteria are implementation guardrails.

### Prior P1: moderator/admin chat and whisper access scope
Status: closed for `/prd-to-tasks --all`, with blocked dependency tasks required for broad admin search.

Evidence:
- `.memory-bank/contracts/security-and-platform.md` now explicitly overrides broader PRD wording for MVP and requires moderator chat/whisper access to be case-bound by report id or explicit break-glass operation.
- The same contract defines the required access-grant shape: actor role, reason code, target chat ids, message window, expiry and audit payload.
- Direct moderator lookup of arbitrary `whisper_id` is disallowed unless backed by case grant or break-glass.
- Broad `/admin/chat-search` is explicitly not implementation-ready until scope, retention, redaction and audit review are specified.
- `.memory-bank/features/FT-012-moderation-and-safety.md` binds moderator access to case-bound/break-glass rules and blocks `/admin/chat-search` until detailed rules exist.
- `.memory-bank/features/FT-013-admin-geo-and-roles.md` requires admin chat search, if implemented, to be scoped, audited and retention-aware under the security/platform contract.
- `.memory-bank/spec-backlog.md` keeps Admin chat search detailed spec as a P1 item before implementing that feature group.

Residual risk:
- `doc/EndpointMap.md` still lists `GET /whispers/{whisper_id}/messages?cursor` auth as `participant/moderator`; task generation must normalize this through the security contract as `participant` or `moderator with case grant/break-glass`, not as arbitrary moderator browsing.
- This is not a blocker if `/prd-to-tasks --all` emits the moderator access grant and admin chat search work as dependency/blocked tasks before any ready implementation task touching private chat/whisper access.

### Prior P1: Telegram WebView session transport gate
Status: closed for `/prd-to-tasks --all`.

Evidence:
- `.memory-bank/contracts/security-and-platform.md` requires Telegram `initData` signature/hash validation, bounded `auth_date` TTL, no raw `initData` logging or persistence, protected secrets, session binding to Telegram user id and Account id, server-side logout, and no localStorage tokens.
- The contract requires HTTP-only Secure SameSite-compatible cookie transport where supported and mandates stopping for ADR before bearer token storage if Telegram WebView testing proves cookies impossible.
- `.memory-bank/features/FT-001-account-and-character-onboarding.md` now includes a pre-implementation acceptance criterion requiring Telegram WebView cookie/session validation or an ADR for an approved non-localStorage alternative before `/auth/telegram` implementation.

Residual risk:
- The actual WebView compatibility result is still an implementation dependency, but it is now correctly represented as a gate/ADR task rather than an unbounded implementation choice.

### Prior P1: per-event SSE/outbox payload allowlist readiness
Status: closed for `/prd-to-tasks --all`, with per-event dependency tasks required.

Evidence:
- `.memory-bank/contracts/security-and-platform.md` states event payloads must be allowlisted per event type before implementation, subscriber authorization/topic filtering must be defined before FT-016, and every event-emitting task must include an `EventPayloadSpec` with allowed fields, forbidden fields, recipient/topic authorization and contract tests.
- The same contract provides initial event groups, initial per-event constraints and explicit forbidden payload classes for exact coordinates, raw auth data, secrets, private chat content without grant, and unrelated/private data.
- `.memory-bank/features/FT-016-realtime-sse.md` now requires every emitted event type to have a per-event payload allowlist and topic authorization test before implementation; absent allowlist means the event-producing task is not `ready`.
- `.memory-bank/spec-backlog.md` keeps per-event SSE/outbox payload field allowlists and topic authorization tests as P1 work before implementing event-producing tasks.

Residual risk:
- The current allowlist is sufficient as a generation rule but not as a full field-by-field implementation spec for every event in `doc/EndpointMap.md`. `/prd-to-tasks --all` must generate EventPayloadSpec dependency tasks and must not mark event-producing slice tasks ready until their per-event specs exist.

## Cross-Document Drift Notes
- `doc/ARCHITECTURE.md` still has open-decision language for exact visible geolocation, but `.memory-bank/contracts/security-and-platform.md` and FT-002 now define an MVP-safe default. Treat this as documentation cleanup, not a blocker.
- `doc/EndpointMap.md` still has broad skeleton auth labels for some sensitive endpoints, especially whisper moderator access and admin chat search. Treat `EndpointMap` as a skeleton and apply the stricter security/platform contract when generating tasks.
- `doc/EndpointMap.md` section 16 still lists exact SSE payloads/topic filtering and exact admin chat search as open detailed specs. This is acceptable if `/prd-to-tasks --all` converts them into dependency/blocked tasks before implementation.

## Final Verdict
- P0 blockers: none found.
- P1 blockers still blocking `/prd-to-tasks --all`: none found.
- Required condition for approval: generated tasks must preserve the current dependency semantics: Telegram WebView session gate/ADR before `/auth/telegram`; case-grant/break-glass access before moderator chat/whisper access; admin chat search blocked until detailed spec; EventPayloadSpec before any event-producing implementation task.

VERDICT: APPROVE

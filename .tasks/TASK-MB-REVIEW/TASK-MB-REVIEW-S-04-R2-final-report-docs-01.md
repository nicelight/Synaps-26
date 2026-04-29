# TASK-MB-REVIEW S-04-R2 Security/Privacy Re-Review

## Scope

Fresh-context re-review after fixes for security/platform documentation.

Focus areas:
- `.memory-bank/contracts/security-and-platform.md`
- `doc/ARCHITECTURE.md`
- requirements and features for Telegram auth, exact location privacy, moderation access, RBAC, retention, idempotency, outbox/SSE and error anti-leak rules

Reviewed sources:
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/invariants.md`
- `.memory-bank/contracts/index.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/runbooks/index.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/features/FT-005-glade-chat.md`
- `.memory-bank/features/FT-006-whisper-chat.md`
- `.memory-bank/features/FT-007-district-chat.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/features/FT-015-telegram-notifications.md`
- `.memory-bank/features/FT-016-realtime-sse.md`
- `doc/ARCHITECTURE.md`
- `doc/EndpointMap.md`
- `doc/PRD.md`

## Positive Fixes Confirmed

- Canonical architecture document now exists and explicitly defines user/admin/moderator/Telegram webhook/realtime/internal-event contours in `doc/ARCHITECTURE.md:11-19`.
- Architecture now routes sensitive API/SSE/outbox/audit/log payload handling to the security/platform contract in `doc/ARCHITECTURE.md:53-59`.
- Telegram Mini App auth now has normative checks for `initData` signature/hash, bounded `auth_date` TTL, raw payload non-retention in logs/audit/outbox/errors, session binding, replay rejection and protected runtime secrets in `.memory-bank/contracts/security-and-platform.md:11-18`.
- Exact location privacy now blocks normal-user exposure of raw `verified_location`, treats `verified_location` as server-side decision input, requires a display precision decision before map endpoint implementation, and constrains SSE/outbox/audit exact coordinate payloads in `.memory-bank/contracts/security-and-platform.md:19-25`.
- Moderation and admin access now has least-privilege guardrails: case-bound or break-glass access, required grant fields, no arbitrary `whisper_id` moderator lookup without a case grant, and admin chat search scope/retention/redaction/audit prerequisites in `.memory-bank/contracts/security-and-platform.md:26-31`.
- RBAC now has deny-by-default, minimum permission groups, audited role/exact-location/search/break-glass actions, and a ban on moderators granting moderator/admin roles in `.memory-bank/contracts/security-and-platform.md:32-36`.
- Idempotency semantics are materially improved: actor/operation/`operation_id` uniqueness, request fingerprint, same-payload replay behavior, mismatch error and same-transaction commit are defined in `.memory-bank/contracts/security-and-platform.md:45-50`.
- Error envelope anti-leak rules now require public-safe messages, allowlisted details, no secrets/raw auth/exact coordinates/private chat ids/moderation context/internal validation leaks, and generic auth failures in `.memory-bank/contracts/security-and-platform.md:58-62`.

## Findings

### P1: REQ-027 is not fully satisfied because required retention matrices and outbox/SSE allowlists are still deferred, not defined

Evidence:
- `.memory-bank/requirements.md:43` says security/platform contracts MUST define Telegram auth validation, RBAC, retention, idempotency semantics, outbox/SSE payload allowlists and error anti-leak rules before implementation.
- `.memory-bank/contracts/security-and-platform.md:42` says text chat, whisper text, reports, audit events, operation logs and outbox retention require a detailed retention matrix before implementation.
- `.memory-bank/contracts/security-and-platform.md:43` says user-visible deletion, moderation hold, legal/admin hold and physical deletion/anonymization MUST be specified separately.
- `.memory-bank/contracts/security-and-platform.md:53` says event payloads MUST be allowlisted per event type before implementation.
- `.memory-bank/contracts/security-and-platform.md:55` says subscriber authorization and topic filtering rules MUST be defined before implementing FT-016.
- `doc/EndpointMap.md:698-705` still leaves exact JSON schemas, exact SSE payloads/topic filtering, chat search indexes/admin UX, notification list and text-retention-after-deletion open.

Risk:
The security contract now correctly identifies the gate, but it does not yet contain the actual retention matrix or per-event payload allowlist/topic authorization. A task agent can still start a chat/search/realtime/outbox implementation and satisfy the current high-level wording while inventing retention durations, including message bodies in durable events, or exposing broad realtime topics.

Required fix:
- Add a concrete retention/deletion matrix for chat text, whisper text, district/congress text, reports, audit events, operation logs and outbox events.
- Add per-event payload allowlists for at least the event groups in `doc/EndpointMap.md:671-684`, including location precision/redaction and whether message/report bodies are forbidden or permitted.
- Add subscriber authorization/topic filtering rules for FT-016 before any realtime/outbox task is marked implementation-ready.

### P1: Telegram/session security still lacks session lifecycle and token transport rules

Evidence:
- `.memory-bank/contracts/security-and-platform.md:12-18` covers Telegram `initData` verification, stale auth rejection, replay/mismatch failure and protected secrets.
- `.memory-bank/contracts/security-and-platform.md:15` only states that session issuance binds to Telegram user id and Account id.
- `.memory-bank/features/FT-001-account-and-character-onboarding.md:13` requires the user to authenticate through Telegram and receive a session.
- `doc/EndpointMap.md:128` defines `/auth/telegram` but keeps exact DTO/session response fields open via `doc/EndpointMap.md:54` and `doc/EndpointMap.md:700`.

Risk:
The auth entry point is much safer than before, but session TTL, refresh/rotation, revocation, cookie/token storage properties, CSRF posture for cookie sessions, and invalidation on role changes are not yet specified. This is a security-relevant implementation gap for the Telegram auth/session slice.

Required fix:
- Extend the contract or FT-001 detailed spec with session TTL, renewal/rotation, revocation, secure cookie or bearer-token rules, CSRF stance, and server-side invalidation conditions.

### P2: Feature docs do not consistently link high-risk features back to the security/platform contract

Evidence:
- FT-005, FT-012 and FT-013 explicitly reference `.memory-bank/contracts/security-and-platform.md` for admin search/moderation access in `.memory-bank/features/FT-005-glade-chat.md:34`, `.memory-bank/features/FT-012-moderation-and-safety.md:23`, and `.memory-bank/features/FT-013-admin-geo-and-roles.md:23`.
- FT-001 Telegram auth does not link the contract despite auth rules in `.memory-bank/contracts/security-and-platform.md:11-18`.
- FT-002 map presence does not link the contract despite location privacy rules in `.memory-bank/contracts/security-and-platform.md:19-25`.
- FT-015 Telegram webhook does not link the contract despite secret handling rules in `.memory-bank/contracts/security-and-platform.md:17`.
- FT-016 realtime SSE does not link the contract despite payload/topic rules in `.memory-bank/contracts/security-and-platform.md:52-56`.

Risk:
The normative contract is discoverable through `spec-index.md`, but task-scoped agents working from a single FT can miss the security contract. This is a navigation/traceability issue rather than a substantive contradiction.

Required fix:
- Add `Related contract` or `Verification Targets` links from FT-001, FT-002, FT-015 and FT-016 to `.memory-bank/contracts/security-and-platform.md`.

## Non-Blocking Observations

- The old architecture blocker is resolved: `doc/ARCHITECTURE.md` is present and aligned with the modular layered monolith, contours, slices, shared-boundary and sensitive payload rules.
- The old broad moderator access blocker is substantially resolved at contract level because arbitrary whisper lookup now requires a case grant or break-glass record.
- The exact display-location precision policy remains deliberately unresolved, but the contract now explicitly makes it a required decision before map endpoint implementation; this is acceptable only if map-presence implementation tasks are blocked until that decision exists.
- The runbooks index correctly lists future runbooks for moderation case access, secret rotation, data retention/deletion, incident response and location privacy audits, but no executable runbooks exist yet in `.memory-bank/runbooks/index.md:7-9`.

## Blocking Fix List

Before approving implementation-ready status for the affected slices, add:

1. Concrete retention/deletion matrix for chat/report/audit/operation/outbox data.
2. Concrete outbox/SSE event payload allowlists and topic authorization/filtering rules.
3. Session lifecycle/token transport rules for Telegram auth sessions.

## VERDICT: REJECT

The previous P0 security gaps are mostly fixed as normative guardrails, but the current spec layer still defers required retention and outbox/SSE allowlists that REQ-027 says must be defined by the security/platform contract before implementation. Approve after those concrete matrices/allowlists and Telegram session lifecycle rules are added.

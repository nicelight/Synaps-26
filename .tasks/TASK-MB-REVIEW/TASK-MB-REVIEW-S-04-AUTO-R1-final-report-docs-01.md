# TASK-MB-REVIEW S-04-AUTO-R1 Security/Privacy Review

## Scope
- Reviewed: `doc/PRD.md`, `doc/ARCHITECTURE.md`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/invariants.md`, `.memory-bank/features/`, `.memory-bank/adrs/`.
- Focus: auth, Telegram init data, secrets/logging, RBAC, moderator/admin sensitive access, exact location privacy, retention, idempotency, outbox/SSE payload allowlists.

## Findings

### P1: Exact location exposure policy is not closed before map-presence implementation
- Evidence:
  - `doc/PRD.md:176-183` says exact geolocation visibility is available in product, map uses `display_location`, exact actions use `verified_location`, and suspicious geo may still update display.
  - `doc/PRD.md:210-213` defines retention for recent/anomaly location records, but not the precision/redaction policy for `display_location` exposed to other users.
  - `doc/ARCHITECTURE.md:355-362` lists exact meaning of visible exact geolocation as an open architecture decision, with safe default to expose `display_location`, protect `verified_location`, and confirm precision policy.
  - `.memory-bank/contracts/security-and-platform.md:25-31` explicitly states normal map responses MUST expose only `display_location`, MUST NOT expose raw `verified_location`, and `display_location` precision policy is required before map endpoint implementation.
  - `.memory-bank/features/FT-002-map-presence.md:17-25` defines map-presence acceptance criteria but does not include the required display-location precision/redaction decision as an explicit blocking criterion.
- Risk: autonomous implementation of `/map/characters`, SSE map events, or premium/moderator/admin location views can leak precise live location or normalize unsafe exact-location exposure.
- Required fix: before implementing FT-002/FT-016 map payloads, add a concrete precision/redaction policy for other users' `display_location`, including normal, premium, moderator/admin, invisible-character, and SSE cases.

### P1: Moderator/admin chat and whisper access remains contradictory/open for autonomous execution
- Evidence:
  - `doc/PRD.md:306-320` says moderators see all chats including whispers within operational access.
  - `doc/PRD.md:289-290` requires text history storage so administrators can quickly search all conversations.
  - `doc/PRD.md:546-548` says complaint handling may need limited related chat-content access and must be explicitly confirmed in the next requirements iteration.
  - `doc/PRD.md:1028-1033` narrows moderator context to relevant reporter conversations and requires whisper access audit.
  - `doc/ARCHITECTURE.md:150-154` marks moderator sensitive chat/whisper context as audited and subject to unresolved access-scope decision.
  - `.memory-bank/contracts/security-and-platform.md:33-39` requires case-bound or break-glass access and blocks admin chat search until scope, retention, redaction and audit review are defined.
  - `.memory-bank/features/FT-005-glade-chat.md:27`, `.memory-bank/features/FT-012-moderation-and-safety.md:21-24`, and `.memory-bank/features/FT-013-admin-geo-and-roles.md:23` acknowledge the block, but the PRD still contains broader wording.
- Risk: agents can implement broad moderator/admin browsing or search based on PRD lines before applying the stricter contract, exposing private whispers and unrelated chat history.
- Required fix: close the operational access spec before chat/admin-search tasks: define case grant shape, reason codes, message window, expiry, retention, redaction, audit payload, and whether broad admin search exists in MVP.

### P1: Telegram Mini App session transport requires a pre-implementation platform decision
- Evidence:
  - `.memory-bank/contracts/security-and-platform.md:11-23` requires Telegram `initData` signature/hash validation, bounded `auth_date` TTL, no raw `initData` logging/persistence, protected bot token config, HTTP-only Secure SameSite-compatible cookie where supported, and no localStorage tokens.
  - `.memory-bank/contracts/security-and-platform.md:19` says implementation MUST stop for ADR before using bearer token storage if Telegram WebView testing proves cookies impossible.
  - `doc/ARCHITECTURE.md:135-140` says auth/session originates from Telegram Mini App login/init data, but does not close the WebView cookie/session transport decision.
  - `.memory-bank/features/FT-001-account-and-character-onboarding.md:30-33` lists `/auth/telegram` verification targets but does not include the cookie/WebView compatibility gate.
- Risk: autonomous auth implementation can fall back to bearer/localStorage token handling or inconsistent session behavior in Telegram WebView, weakening account/session security.
- Required fix: add an explicit FT-001 gate/ADR task for Telegram WebView cookie behavior before coding session issuance. If cookies are not viable, record the approved alternative and storage constraints before implementation.

### P1: SSE/outbox payload allowlists are only initial/group-level, not implementation-ready per event type
- Evidence:
  - `.memory-bank/contracts/security-and-platform.md:71-76` says event payloads MUST be allowlisted per event type before implementation and subscriber authorization/topic filtering must be defined before FT-016.
  - `.memory-bank/contracts/security-and-platform.md:77-109` provides initial event groups and selected per-event constraints, but many mutation events from `.memory-bank/contracts/mutation-contract.md:20-35` are not fully field-specified.
  - `.memory-bank/features/FT-016-realtime-sse.md:31-37` lists SSE endpoints and event groups, but does not require per-event field allowlists or topic authorization tests as acceptance criteria.
  - `doc/ARCHITECTURE.md:162-168` requires realtime payloads to follow event allowlists and topic authorization from security/platform contracts.
- Risk: autonomous FT-016 or outbox-producing tasks can serialize domain entities or broad payloads into SSE/outbox, leaking exact coordinates, private chat ids/content, moderation context, or internal fields.
- Required fix: before FT-016 and event-emitting slice tasks, define per-event DTO fields and forbidden fields for each emitted event in the mutation matrix, plus topic authorization tests.

## Positive Controls Observed
- Telegram auth contract covers signature/hash validation, `auth_date` TTL, replay failure, protected secrets, no raw `initData` logging, session rotation/revocation and localStorage prohibition: `.memory-bank/contracts/security-and-platform.md:11-23`.
- Error anti-leak rules exist in both API and security contracts: `.memory-bank/contracts/api-contract.md:42-47`, `.memory-bank/contracts/security-and-platform.md:110-114`.
- Idempotency is specified with actor/operation scope, payload fingerprint, mismatch behavior, same-transaction mutation, and tests: `.memory-bank/contracts/security-and-platform.md:64-69`, `.memory-bank/contracts/mutation-contract.md:13-18`, `.memory-bank/contracts/mutation-contract.md:42-44`.
- Retention defaults exist for location reports, anomalies, media, chat text, whispers, reports, audit, operation logs and outbox: `.memory-bank/contracts/security-and-platform.md:47-62`.
- Backend-authoritative geo and display/verified separation are reinforced by invariants and ADR: `.memory-bank/invariants.md:11-24`, `.memory-bank/adrs/ADR-003-server-authoritative-geo.md:7-18`.

## Final Verdict
- P0 blockers: none found.
- P1 blockers: 4.

VERDICT: REJECT

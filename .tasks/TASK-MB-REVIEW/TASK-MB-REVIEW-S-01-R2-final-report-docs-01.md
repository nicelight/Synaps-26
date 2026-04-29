# TASK-MB-REVIEW S-01-R2 Docs Re-Review

Fresh-context re-review after fixes.

Scope: `doc/ARCHITECTURE.md`, `.memory-bank/architecture`, contracts/states/runbooks routers, C4/layer/slice boundaries, and missing ADR blockers.

## Findings

### P0: ADR layer is still not execution-ready for already-canonical architecture decisions

- Evidence: `.memory-bank/adrs/` contains only `ADR-000-template.md`.
- Evidence: `doc/ARCHITECTURE.md:7-18` already commits the MVP to a modular layered monolith, no microservices/Redis/external brokers, explicit contours, SSE realtime, and PostgreSQL outbox.
- Evidence: `doc/ARCHITECTURE.md:46-52` defines shared-boundary rules and `RealtimePublisher` as a port.
- Impact: these are not minor notes; they constrain implementation topology, dependency direction, persistence/event delivery, realtime transport, and shared extraction policy. Without accepted ADRs, future tasks can change or bypass these decisions without an explicit decision trail.
- Required fix: add ADRs for at least modular layered monolith/vertical slices, PostgreSQL/PostGIS + outbox as transactional event source, SSE behind `RealtimePublisher` with no external broker default, server-authoritative geo/privacy boundaries, and shared-boundary extraction rules.

### P1: State-machine layer is routed but not specified

- Evidence: `.memory-bank/states/index.md:7-16` lists required state specs for `LocationState`, `TrustLevel`, `GladeChat`, `GladeChatParticipant`, `FriendshipRequest`, `FamilyLeaveRequest`, `FamilyVote`, `MiniGameRoom`, and `Report`.
- Evidence: `.memory-bank/states/` contains only `index.md`; there are no per-state lifecycle specs.
- Evidence: `doc/ARCHITECTURE.md:23-24` assigns state machines and policy decisions to application/domain layers, but does not define transitions, guards, terminal states, or invalid transitions.
- Impact: implementation of map presence, chat, friendship, family governance, mini-game rooms, and moderation would require agents to invent domain behavior during coding.
- Required fix: create atomic state specs before related feature execution. Minimum blockers before broad implementation: `LocationState`, `GladeChat`, `FriendshipRequest`, `FamilyVote`, and `Report`.

### P1: Architecture router exists, but C4/module boundary detail remains too thin for autonomous execution

- Evidence: `doc/ARCHITECTURE.md:11-18` names contours and `doc/ARCHITECTURE.md:27-44` lists capability slices.
- Evidence: `doc/ARCHITECTURE.md:20-25` defines generic per-slice layers, but does not map specific contours to slice owners, exposed contracts, allowed consumers, or forbidden dependencies.
- Evidence: `.memory-bank/architecture/index.md:7-9` only routes to canonical architecture, contracts, and invariants; there is no slice-boundary matrix or C4 L2/L3 view beyond the compact canonical draft.
- Impact: the current architecture fixes the previous missing-source blocker, but cross-contour ownership is still ambiguous for admin/moderator access, Telegram webhook, realtime SSE, and internal outbox events. This is especially risky because many slices interact through location, chat, moderation, and realtime boundaries.
- Required fix: add a compact C4/boundary support doc or extend `doc/ARCHITECTURE.md` with a matrix: contour, owning slice, touched layers, exposed contract/port, allowed consumers, and forbidden dependencies.

### P1: Contract layer is improved but still leaves endpoint/SSE payload and moderation boundaries open

- Evidence: `.memory-bank/contracts/security-and-platform.md:11-62` now defines important security/platform rules for Telegram auth, location privacy, moderation/admin access, RBAC, retention, idempotency, outbox/SSE payloads, and error anti-leak behavior.
- Evidence: `.memory-bank/contracts/index.md:9-10` explicitly says detailed per-slice DTO schemas remain draft/open in `doc/EndpointMap.md` and must be specified before each endpoint group.
- Evidence: `doc/EndpointMap.md:698-705` still lists exact JSON schemas, exact SSE payloads/topic filtering, admin chat search indexes/UX, notification list, background location behavior, and retention after chat deletion as open.
- Impact: the new security/platform contract is a useful blocker contract, but it is not enough to implement API/SSE/admin-chat-search groups contract-first. The risk is not that all DTOs must exist today; the risk is that task execution can start against advertised normative contracts while key boundaries remain intentionally open.
- Required fix: before implementing endpoint groups, add boundary contracts for common API/error envelope, idempotency/operation log, SSE envelope/topic filtering, location DTO/privacy precision, and moderator/admin case-bound access.

### P1: Runbook router exists, but high-risk operational procedures remain only TODOs

- Evidence: `.memory-bank/runbooks/index.md:7-9` states no executable operational runbooks are active yet and lists required future runbooks for moderation case access, secret rotation, data retention/deletion, incident response, and location privacy audits.
- Evidence: `doc/ARCHITECTURE.md:53-58` treats exact location, Telegram raw auth payloads, secrets, private chat content, and moderator context as sensitive data.
- Impact: this is acceptable for early planning, but not acceptable before implementing high-risk moderation, admin, retention, auth, or location flows. The project now clearly labels the gap, but the gap is still blocking those slices.
- Required fix: add minimal runbooks before execution of affected features: Telegram/webhook secret rotation, retention/deletion cleanup, moderator case access audit, privacy/logging audit, and incident response for sensitive data exposure.

## Positive Changes Since Prior Review

- `doc/ARCHITECTURE.md` now exists and establishes the canonical MVP architecture source expected by `AGENTS.md`.
- `.memory-bank/architecture/index.md`, `.memory-bank/contracts/index.md`, `.memory-bank/states/index.md`, and `.memory-bank/runbooks/index.md` now exist as routers/placeholders.
- `.memory-bank/contracts/security-and-platform.md` now covers several previously blocking security/platform concerns, including Telegram auth validation, exact-location minimization, RBAC, retention gaps, idempotency semantics, outbox/SSE payload allowlists, and error anti-leak rules.

## Decision

The fixes address the previous missing-router and missing-canonical-architecture blockers, but the architecture package is not yet ready for autonomous implementation waves. The remaining blockers are not cosmetic: missing ADRs, missing state-machine specs, thin C4/slice boundary mapping, incomplete boundary contracts, and TODO-only operational runbooks would force implementation agents to infer architecture-sensitive behavior.

VERDICT: REJECT

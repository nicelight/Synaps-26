# TASK-MB-REVIEW S-01 Architect Review

Fresh-context review of `.memory-bank/` architecture after PRD bootstrap.

Scope: C4 layering, vertical-slice boundaries, architecture support docs, dependencies, missing ADRs, and absence of `doc/ARCHITECTURE.md`.

## Findings

### P0 - Canonical architecture source is missing

- `AGENTS.md` requires `doc/ARCHITECTURE.md` as canonical architecture source for slices, layers, contours and shared-boundary rules.
- File is absent in workspace.
- `.memory-bank/spec-index.md` line 44 acknowledges the gap and redirects to PRD section 14 plus BRIEF architectural foundation as draft guidance.
- This is not enough for execution: PRD/BRIEF describe principles, but do not provide an implementable architecture map with C4 views, contours, module boundaries, dependency rules, and shared extraction policy.

Impact: agents cannot reliably answer the required pre-edit micro-check: owning slice, owning contour, touched layers, and whether `shared` is justified.

Required fix: create `doc/ARCHITECTURE.md` before implementation waves. It should be the canonical architecture document and link back to `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`, `.memory-bank/invariants.md`, and relevant ADRs.

### P0 - Architecture support folders are routed but empty

- `.memory-bank/index.md` routes to `.memory-bank/architecture/`, `.memory-bank/contracts/`, `.memory-bank/states/`, and `.memory-bank/runbooks/`.
- These directories exist but contain no docs.
- `.memory-bank/spec-index.md` declares contracts, states and runbooks as normative domains, but no actual normative docs exist there.

Impact: the Memory Bank advertises architecture support docs that do not exist. This creates false confidence for `/execute`, `/verify`, `/red-verify`, and autonomous flows that expect task-scoped architecture/contracts/states/runbooks.

Required fix: add at least minimal routers and starter docs:
- `.memory-bank/architecture/index.md`
- `.memory-bank/architecture/c4.md` or equivalent architecture map
- `.memory-bank/architecture/slices-and-boundaries.md`
- `.memory-bank/contracts/index.md`
- `.memory-bank/states/index.md`
- `.memory-bank/runbooks/index.md`

### P1 - C4 layering is only partially represented

- C4 L1 is present in `.memory-bank/product.md`.
- C4 L2 is present through `.memory-bank/epics/EP-*.md`.
- C4 L3 is present through `.memory-bank/features/FT-*.md`.
- C4 L4 exists only as a backlog template in `.memory-bank/tasks/backlog.md`; there are no concrete implementation plans or task cards yet.
- There is no explicit C4 architecture view that maps system context, containers/contours, components/slices, and code/module boundaries.

Impact: product decomposition is usable, but architecture decomposition is not yet reviewable. In particular, frontend/backend/admin/bot/realtime contours are named in PRD, but not normalized as architecture boundaries in Memory Bank.

Required fix: document C4 views explicitly:
- L1 Product/System Context: Telegram Mini App, Telegram Bot, Web Admin, Backend API, PostgreSQL/PostGIS, SSE clients.
- L2 Containers/Contours: user UI contour, operations/admin contour, bot contour, backend modular monolith, persistence/realtime infrastructure.
- L3 Components/Slices: the 16 feature slices and their owning modules.
- L4 Implementation guidance: expected module/layer shape and task-level constraints.

### P1 - Vertical-slice boundaries are named but not governed

- PRD section 14 defines modular layered monolith and layers: `presentation`, `application`, `domain`, `infrastructure`.
- PRD section 15 proposes vertical slices.
- `.memory-bank/features/index.md` lists 16 feature docs matching the product decomposition.
- However, no architecture doc defines dependency direction, allowed cross-slice calls, contracts/interfaces, ownership of shared entities, or how contours interact with owning slices.

High-risk boundary examples:
- `map-presence`, `glade-chat`, `district-chat`, `friendship`, `family-foundation`, and `local-minigame-foundation` all depend on `verified_location` semantics.
- `geo-zones-and-spots`, `district-chat`, and `admin-geo-and-roles` share `GeoZone` concepts.
- `moderation-and-safety` needs controlled access into chat and report contexts across local communication slices.
- `realtime-sse` cuts across most feature slices through `RealtimePublisher` and events.
- `operation_id` and `OutboxEvent` are cross-cutting, but no shared-boundary policy defines where their infrastructure lives.

Impact: autonomous implementation could push business rules into shared services or infrastructure because no owning-boundary rule exists.

Required fix: add a slice-boundary matrix that states owning slice, exposed contracts, allowed consumers, and forbidden dependencies for each cross-slice concept.

### P1 - Missing ADRs for already-decided architecture choices

- `.memory-bank/adrs/` contains only `ADR-000-template.md`.
- Product docs already contain decisions that should be ADRs because they materially constrain implementation and future changes.

Missing ADRs:
- Modular layered monolith with vertical slices instead of microservices.
- PostgreSQL/PostGIS as persistence and geo calculation foundation.
- SSE behind `RealtimePublisher`, no WebSocket in MVP.
- No Redis, queues, or external brokers in MVP.
- OutboxEvent written in the same transaction as domain state changes.
- Server-authoritative geo rules with split `display_location` and `verified_location`.
- Telegram Mini App auth/session boundary and admin role model.

Impact: major decisions are embedded in PRD/BRIEF rather than durable architecture decision records. This weakens drift control when implementation tradeoffs appear.

Required fix: create ADRs for the above decisions, at least for monolith/slices, persistence/PostGIS, realtime/SSE, and outbox/idempotency before implementation.

### P1 - State-machine specs are explicitly required but absent

- PRD section 14 lists state machines requiring detailed specs before related slice implementation: `LocationState`, `TrustLevel`, `GladeChat`, `GladeChatParticipant`, `FriendshipRequest`, `FamilyLeaveRequest`, `FamilyVote`, `MiniGameRoom`, `Report`.
- `.memory-bank/states/` is empty.

Impact: stateful slices are not ready for implementation without inventing behavior during coding.

Required fix: create state specs before implementing the affected features, beginning with `LocationState`, `GladeChat`, `FriendshipRequest`, `FamilyVote`, and `Report` because they influence multiple boundaries and safety rules.

### P2 - Contracts are only present as a draft endpoint map

- `doc/EndpointMap.md` is a useful v0 API/DTO/event skeleton.
- `.memory-bank/contracts/` is empty despite being declared normative in `.memory-bank/spec-index.md`.
- EndpointMap itself states exact JSON schemas, SSE payloads, topic filtering, chat search indexes, notification list, Telegram/WebView background behavior, and retention after chat deletion are still open.

Impact: API-level implementation can start only for skeleton planning, not for stable contract-first work.

Required fix: promote the critical parts of `doc/EndpointMap.md` into `.memory-bank/contracts/` documents by boundary, starting with common error envelope, idempotency/operation_id, SSE envelope, location DTOs, and admin/moderator access contracts.

### P2 - Runbooks are missing for operationally sensitive flows

- `.memory-bank/runbooks/` is empty.
- Requirements include location privacy, moderation access, reports, blocks, admin role changes, chat search, and retention.

Impact: operations/security-sensitive implementation lacks a durable HOW/verify reference.

Required fix: add initial runbooks for sensitive logging checks, moderator/admin access audit review, location retention cleanup, report handling, and SSE reconnect/resync troubleshooting.

## Positive Observations

- Product and requirements decomposition is coherent: `.memory-bank/product.md`, `.memory-bank/requirements.md`, epics, and features align with the PRD bootstrap.
- C4 product hierarchy is present at L1-L3 and uses stable IDs: `REQ-*`, `EP-*`, `FT-*`.
- Core invariants are captured in `.memory-bank/invariants.md`, including backend-authoritative geo, Account/Character split, display/verified location split, `operation_id`, `OutboxEvent`, `RealtimePublisher`, and no Redis/brokers/microservices by default.
- `.memory-bank/testing/index.md` correctly prioritizes domain state machines, endpoint contracts, geo rules, idempotency, access control, and privacy checks.

## Dependency Review

The current feature ordering is broadly reasonable but not execution-ready without architecture docs.

Dependency-sensitive clusters:
- `FT-001`, `FT-002`, `FT-003`, `FT-004` form the foundation for identity, location, map rendering, statuses and geo objects.
- `FT-005`, `FT-006`, `FT-007` depend on verified location and chat/message contracts.
- `FT-008` depends on glade chat participation and verified handshake checks.
- `FT-009`, `FT-010`, `FT-011` depend on friendship and family state rules.
- `FT-012`, `FT-013` cut across chat, account, character, geo and family data and require audit boundaries.
- `FT-016` is cross-cutting and should expose `RealtimePublisher` contracts rather than owning business behavior.

Required before task decomposition:
- Define cross-slice dependency rules and allowed interfaces.
- Define whether shared primitives include only IDs, DTO envelopes, auth context, transaction/outbox/idempotency primitives, and geo math primitives.
- Explicitly forbid shared business rules for friendship, family, chat, and geo-policy decisions unless an ADR approves extraction.

## Recommended Fix List

1. Create `doc/ARCHITECTURE.md` as the canonical architecture document required by `AGENTS.md`.
2. Add `.memory-bank/architecture/index.md` and a C4/boundary doc linked from `.memory-bank/index.md` and `.memory-bank/spec-index.md`.
3. Add ADRs for monolith/slices, PostgreSQL/PostGIS, SSE/RealtimePublisher, no brokers/Redis, outbox/idempotency, and server-authoritative geo.
4. Add state specs for state machines explicitly listed in PRD section 14 before implementing related features.
5. Add contract docs for common API envelope, operation_id/idempotency, SSE envelope, location DTOs, and admin/moderator access.
6. Add runbook stubs for privacy logging, retention, moderation access audit, report handling, and SSE resync.
7. Add a slice dependency matrix before generating executable TASK cards.

## Verdict Rationale

The Memory Bank is a good PRD bootstrap output, but it is not yet architecture-complete. The absence of `doc/ARCHITECTURE.md` plus empty architecture/contracts/states/runbooks directories means agents would need to infer critical implementation boundaries from PRD prose. That violates the project specs-first policy for architecture-sensitive work.

VERDICT: REJECT

# Architecture: Synaps MVP

Version: 1.0 draft  
Date: 2026-04-28  
Status: canonical draft for MVP architecture  
Source of truth inputs: `.memory-bank/prd.md`, `doc/BRIEF.md`, `.memory-bank/glossary.md`, `doc/EndpointMap.md`

## 1. Purpose

This document defines the canonical architecture boundaries for Synaps MVP.

It exists to:
- keep MVP implementation simple and predictable for AI-first development;
- deliver product value as narrow end-to-end capability slices;
- prevent business rules from leaking into transport, UI, shared utilities or neighboring slices;
- make task decomposition safe by forcing each task to name owning slice, contour, touched layers and verification gates;
- avoid MVP overengineering: no microservices, Redis, external queues, external brokers or premature shared business abstractions.

## 2. Canonical Architecture Model

Synaps MVP is a modular layered monolith organized around vertical capability slices.

### 2.1 Primary Design Unit

The primary unit of design, planning and delivery is a vertical capability slice.

Each slice:
- delivers one user-facing, operational or domain capability;
- owns its domain invariants and state machine;
- has explicit API/contracts where other slices need access;
- has acceptance scenarios and minimum verification gates;
- should be implementable locally without broad unrelated edits;
- should produce a human-verifiable demo result whenever possible.

### 2.2 Layers Inside A Slice

Inside each slice, use these layers:
- `presentation`: HTTP/SSE endpoints, request/response DTO validation, frontend/admin adapters where applicable;
- `application`: use case orchestration, auth/RBAC checks, idempotency boundary and transaction boundary;
- `domain`: entities, invariants, state machines and business policy decisions;
- `infrastructure`: PostgreSQL/PostGIS persistence, audit/outbox storage, external provider adapters and technical repositories.

Dependency rule:
- business rules must not depend on framework, transport or provider details;
- `presentation` and `infrastructure` may adapt to technical concerns, but must not own domain decisions;
- cross-slice access goes through explicit contracts/interfaces or read models;
- shared business logic is an exception, not a default.

## 3. C4 Snapshot

### 3.1 C1 System Context

Synaps serves:
- Telegram Mini App users;
- moderators and admins in Web Admin;
- Telegram Bot/Webhook integration;
- map tile/style provider;
- backend API and realtime subscriptions.

Backend owns product rules and data persistence. Map renderer and client-side geo helpers are not authoritative for exact actions.

### 3.2 C2 Containers

- Mini App frontend: map-first user interface, onboarding, status selection, local chat UI, friendship and family flows.
- Web Admin frontend: moderator/admin operations, report handling, role operations and geo markup UI.
- Backend API: HTTP commands/queries, auth/session, domain slices, application services and SSE endpoint.
- PostgreSQL/PostGIS: domain data, geo queries, operation logs, audit events and outbox events.
- Telegram Bot/Webhook adapter: incoming bot updates and outbound MVP notifications.
- Map tile/style provider: external renderer input for MapLibre; never owns domain geo rules.

### 3.3 C3 Components

- Slice components: presentation, application, domain and infrastructure.
- Platform components: auth/session, RBAC, idempotency, error envelope, audit, outbox, realtime publisher, geo primitives and provider adapters.
- Contracts: API/DTO contract, mutation/idempotency contract, data ownership contract and security/platform contract.

## 4. Capability Slices MVP

| Slice | Product value | Main acceptance scenarios | Primary contour |
|---|---|---|---|
| `account-and-character-onboarding` | User enters the world with Account/Character split | Telegram auth, profile, gender, avatar, geo consent, starting status, `wanderer/provisional` skill state | User |
| `status-selection` | User expresses social intent on the map | preset status, custom status locked by family or `7` friends | User |
| `map-presence` | User sees nearby people and map state | beams not avatars, max `30` viewport characters, display/verified location split, invisibility | User |
| `geo-zones-and-spots` | Geo domain model for districts and spots | GeoZone invariants, district/spot rules, social/trash spot visibility | User/Admin support |
| `glade-chat` | Public local conversations around participants | `50 m` glade visibility, participant retention, leader/guards, pin/private/close prompt | User |
| `whisper-chat` | Private one-to-one local conversation | one active whisper, participant-only content, operational moderation access | User/Moderator |
| `district-chat` | Persistent district communication | write only from verified district location, persistent history | User |
| `friendship` | Offline-confirmed social trust | same public chat progress, near-synchronous handshake-distance confirmation | User |
| `family-foundation` | Durable social group foundation | `5` full-mesh friends, family creation, members, elders, leave flow | User |
| `family-governance` | Family decisions remain auditable | elder vote thresholds, blocked decisions without valid council | User |
| `congress-chat` | Family council chat | active family elders only, persistent congress history | User |
| `moderation-and-safety` | Safety operations | reports, blocks, unblocks, moderator context and audit | User/Moderator |
| `admin-geo-and-roles` | Admin operates roles and geo markup | roles, admin-only character fields, city/district/spot create/update/disable UI and commands | Admin |
| `local-minigame-foundation` | Future local mini-game base without gameplay | definitions, rooms, sessions, participants, trust warnings | User |
| `telegram-notifications` | Basic bot notifications outside Mini App | Telegram webhook, moderation/service and critical social notification foundation | Telegram webhook |

### 4.1 Geo/Admin Ownership Decision

`geo-zones-and-spots` owns geo-domain invariants: GeoZone semantics, District/Spot domain rules, geometry constraints and user-visible geo behavior.

`admin-geo-and-roles` owns admin geo mutations and operational UI orchestration: create/update/disable cities, districts and spots, location list grouping and admin map actions. Admin commands must call or reuse geo-domain validation contracts; they must not duplicate or bypass geo invariants.

## 5. Platform Technical Capabilities

`realtime-sse` is a platform technical capability, not a product vertical slice from PRD section 15.

It owns:
- SSE connection lifecycle;
- cursor/last-event-id handling;
- reconnect and resync behavior;
- topic filtering and viewport subscription transport;
- integration with `RealtimePublisher` and authorized outbox/read-model payloads.

It must not own:
- domain business rules;
- chat visibility decisions;
- geo calculations for exact actions;
- family/friendship/moderation state transitions.

## 6. Traceability From PRD Flows To Slices

| PRD user flow | Primary slices | Supporting slices |
|---|---|---|
| Scenario A: search by statuses and meet nearby people | `map-presence`, `status-selection`, `glade-chat`, `whisper-chat`, `friendship` | `account-and-character-onboarding`, `geo-zones-and-spots`, `realtime-sse` |
| Scenario B: district life through `районка` | `district-chat`, `geo-zones-and-spots`, `map-presence` | `admin-geo-and-roles`, `realtime-sse` |
| Scenario C: social progression | `friendship`, `family-foundation`, `family-governance`, `congress-chat` | `status-selection`, `map-presence`, `realtime-sse` |
| Operations and safety | `moderation-and-safety`, `admin-geo-and-roles` | `glade-chat`, `whisper-chat`, `district-chat`, `congress-chat`, `security/platform` |
| Mini-game foundation | `local-minigame-foundation` | `map-presence`, `geo-zones-and-spots`, `realtime-sse` |
| Telegram notifications | `telegram-notifications` | outbox/event-producing product slices, `realtime-sse` where relevant |

This traceability keeps PRD flows as acceptance sources while preserving narrow slice boundaries for implementation tasks.

## 7. Contours

### 7.1 User Contour: Telegram Mini App

- Auth/session originates from Telegram Mini App login/init data.
- Primary UX starts from map, not chat/profile.
- User commands go through backend APIs; client map calculations are preview-only.
- Exact actions use backend-verified location and domain rules.
- Main slices: onboarding, status, map presence, chats, friendship, families, mini-game foundation.

### 7.2 Admin Contour: Web Admin

- Admin operates reports, roles, geo markup, special character fields and family review.
- Admin geo mutations live in `admin-geo-and-roles`, validated by geo-domain contracts.
- Admin actions that affect roles, geo, gender, `просвященный`, blocks or reports must be audited.
- Moderators must not appoint moderators unless an explicit role policy changes this.

### 7.3 Moderator Contour

- Moderator tools serve report review and safety operations.
- Moderator access to sensitive chat/whisper context is operational, audited and case-bound according to `.memory-bank/contracts/security-and-platform.md` and `.memory-bank/runbooks/moderation-case-access.md`.
- Broad staff browsing of chat history is blocked in MVP; case-scoped access or break-glass is the only approved operational path.

### 7.4 Telegram Webhook Contour

- Telegram webhook/update transport is untrusted until secret/source verification.
- Webhook handling belongs to `telegram-notifications` presentation/application boundary.
- Bot notifications must not own product decisions; they react to safe domain events or explicit application commands.

### 7.5 Realtime Contour

- Realtime delivery uses SSE in MVP.
- Business rules stay in owning slices; realtime transports already-decided state changes.
- Cursor expiration requires client resync through query endpoints.
- Realtime payloads must follow event allowlists and topic authorization from security/platform contracts.

### 7.6 Internal Event Contour

- Important domain mutations write `OutboxEvent` in the same transaction as state changes.
- Outbox events are internal durable events, not automatically user-visible payloads.
- Realtime and notifications consume or adapt safe event payloads.

## 8. Data Flows

### 8.1 Command Flow

1. `presentation` receives HTTP command or webhook update.
2. Auth/session and RBAC are checked.
3. `application` validates command intent, idempotency and transaction boundary.
4. `domain` validates invariants and state machines.
5. `infrastructure` persists state in PostgreSQL/PostGIS.
6. `OperationLog`, `AuditEvent` and `OutboxEvent` are written where required.
7. Client receives current state, error envelope or revision/cursor where applicable.

### 8.2 Query Flow

1. `presentation` receives query with auth context.
2. Application layer applies visibility/RBAC policy.
3. Read model/repository returns only authorized fields.
4. Sensitive fields are redacted according to contracts.
5. Response DTO follows API contract and error-envelope rules.

### 8.3 Location Report Flow

1. Client reports foreground/background location.
2. Backend applies rate-limit/deduplication and validates freshness, accuracy and impossible speed.
3. Backend decides `display_location`, `verified_location` and `location_state` updates.
4. Suspicious location may update soft display but cannot authorize precise actions.
5. Location anomalies update trust state evidence and retention-bound records.
6. Exact actions trigger forced just-in-time location refresh.

### 8.4 Realtime Flow

1. Product slice mutates state and writes `OutboxEvent` in the same transaction.
2. Realtime publisher reads safe event data or read models.
3. SSE stream sends authorized event envelopes to subscribed clients.
4. Client reconnects with cursor/last event id.
5. If cursor is expired, client resyncs via query endpoints.

### 8.5 Admin Geo Mutation Flow

1. Admin UI sends create/update/disable geo command.
2. `admin-geo-and-roles` checks admin RBAC and operation idempotency.
3. Geo-domain validation from `geo-zones-and-spots` validates geometry, type and state rules.
4. Transaction persists City/GeoZone/District/Spot changes.
5. Admin audit and outbox event are written.
6. Map/user queries observe updated active geo state through read models.

## 9. Shared Boundaries

### 9.1 Allowed Shared / Platform Code

- database/bootstrap primitives;
- HTTP routing primitives and error envelope helpers;
- auth/session primitives;
- RBAC primitives;
- idempotency helpers and `OperationLog` support;
- audit/outbox writers;
- time/UUID primitives;
- safe geo primitives without business ownership;
- DTO serialization helpers;
- Telegram WebView shell/runtime adapters;
- Map provider adapters and MapLibre integration helpers.

### 9.2 Not Allowed In Shared By Default

- business rules of a specific slice;
- glade, friendship, family or moderation state machines;
- orchestration of multi-step product scenarios;
- UI components that belong to one capability only;
- broad repositories that let slices mutate each other's state;
- generic social/geo abstractions created only for convenience.

Rule: start local inside the owning slice. Extract shared code only after repeated use and an explicit decision.

## 10. Backend Repository Structure Baseline

This structure now exists as an early implementation skeleton. The as-is implementation baseline is documented in `.memory-bank/architecture/codebase-baseline.md`; task agents should preserve these boundaries unless a spec update explicitly changes them.

```text
backend/
  src/
    slices/
      account-and-character-onboarding/
        presentation/
        application/
        domain/
        infrastructure/
      status-selection/
      map-presence/
      geo-zones-and-spots/
      glade-chat/
      whisper-chat/
      district-chat/
      friendship/
      family-foundation/
      family-governance/
      congress-chat/
      moderation-and-safety/
      admin-geo-and-roles/
      local-minigame-foundation/
      telegram-notifications/
    platform/
      auth/
      rbac/
      http/
      errors/
      idempotency/
      audit/
      outbox/
      realtime-sse/
      geo/
      config/
      telemetry/
    db/
      migrations/
      seeds/
```

Backend structure rules:
- product business code goes under `slices/<slice>/`;
- transport and cross-cutting technical primitives go under `platform/`;
- migrations/seeds stay in `db/`, but each migration must name owning slice(s);
- `platform/geo` may provide primitives, but not product geo rules.

Current implementation notes:
- slice directories and platform capability directories are mostly placeholders;
- existing executable backend code is concentrated in DB migration/config helpers;
- the platform baseline migration creates `schema_migrations`, `operation_log` and `outbox_events` only;
- frontend and admin source roots exist as metadata-only shells;
- generated `dist/` output and local `node_modules/` may be present in the workspace but are not architecture sources of truth.

## 11. Key Domain Rules With Architectural Impact

- Map is renderer; backend/PostGIS is authoritative for geo rules.
- `display_location` is for map rendering; `verified_location` is for exact actions.
- Glade is computed around `verified_location`; it is not `GeoZone` and is not stored as one.
- Districts and spots use `GeoZone`.
- User map shows beams, not avatars.
- Viewport shows at most `30` characters, with PRD-defined ordering when there are more.
- Suspicious location may update soft display but cannot authorize precise actions.
- Important mutations use `operation_id` and idempotency semantics.
- Domain events use `OutboxEvent` in the same transaction as state changes.
- Media messages are removed from chat and server after `5` minutes.
- Text chat retention/search rules must follow confirmed product/security decisions before implementation.
- Moderator/admin access to sensitive content is audited and subject to operational access rules.

## 12. AI-First Implementation Rules

Before non-trivial implementation, an agent must identify:
- owning capability slice;
- owning contour;
- touched layers;
- relevant contracts and state specs;
- why no shared extraction is needed, or why it is justified;
- acceptance criteria and verification gates.

Default task shape:
- one owning slice;
- one or two touched layers where possible;
- explicit API/data/state boundary if crossing slices;
- verification tied to the acceptance criteria;
- Memory Bank update when behavior or boundaries change.

Do not start implementation from broad technical modules. Start from a PRD feature, acceptance scenario and owning slice.

## 13. Observability And Reliability

- API errors use `{ error: { code, message, details }, trace_id }`.
- `trace_id` must allow server-side correlation without leaking internals to users.
- Raw Telegram `initData`, provider secrets, exact sensitive location payloads and private moderation context must not be logged.
- Critical admin/moderator actions must create audit events.
- Important mutations must be idempotent under repeated `operation_id`.
- SSE clients must support reconnect with cursor/last event id.
- Cursor-expired realtime state requires query resync.
- Telegram background location is not guaranteed; foreground refresh and forced exact-action refresh are required fallbacks.
- Telegram Mini App sessions use the cookie-first decision from `.memory-bank/adrs/ADR-004-telegram-webview-session.md`; localStorage bearer tokens are blocked for MVP.
- MapLibre tile/style loading uses the provider decision from `.memory-bank/adrs/ADR-005-map-provider.md`: project-owned style URL, deployment-configured MapTiler-compatible provider input, and rendering-only fallback. Map provider issues must degrade rendering, not domain rule enforcement.

## 14. MVP Constraints And Anti-Overengineering Rules

- No microservices in MVP.
- No Redis in MVP.
- No external queues or event brokers in MVP.
- No WebSocket-first design in MVP; SSE is the MVP realtime transport.
- No resource economy, inventory, crafting, production buildings or full mini-game gameplay in MVP.
- No broad shared business abstraction without proven repeated need.
- No client-side authority for payment-like, geo, social, moderation or exact-action decisions.
- No direct cross-slice domain mutation.

## 15. Open Architecture Decisions

These decisions must be closed before implementing affected slices:

| Decision | Affected area | Current safe default |
|---|---|---|
| Exact meaning of “visible exact geolocation” | `map-presence`, privacy, API/SSE DTOs | expose `display_location`; protect `verified_location`; confirm precision policy |
| Moderator/admin chat access scope | `moderation-and-safety`, `whisper-chat`, `glade-chat`, admin search | closed for MVP: broad staff browsing is blocked; only case-bound, compliance/export or break-glass access with audit may proceed |
| Text chat retention after leader deletion | chat slices, admin search, retention policy | user-visible deletion hides from UI; physical/moderation retention pending decision |
| Telegram background location feasibility | `map-presence`, Telegram Mini App | foreground updates and forced exact-action refresh are required fallbacks |
| Telegram WebView cookie feasibility | `account-and-character-onboarding`, platform auth/session | use ADR-004 cookie-first path; if target WebView rejects cookie round trips, stop for replacement ADR before bearer-token fallback |
| Exact Telegram notification matrix | `telegram-notifications` | closed for MVP by `TASK-W0-007`: only service/moderation and explicit critical social matrix rows may notify |
| First mini-game definitions | `local-minigame-foundation` | foundation models and room/session flow only; no gameplay/rewards |
| Map tile/style provider | Mini App map rendering | provider-agnostic domain; choose provider by separate research/ADR |

## 16. Related Specs

- `.memory-bank/architecture/slice-boundaries.md`: detailed slice ownership and dependency order.
- `.memory-bank/contracts/api-contract.md`: API/DTO/error/validation rules.
- `.memory-bank/contracts/mutation-contract.md`: `operation_id`, idempotency and outbox rules.
- `.memory-bank/contracts/data-model-contract.md`: persistence ownership and cross-slice data boundaries.
- `.memory-bank/contracts/security-and-platform.md`: security, privacy, RBAC, retention and event payload constraints.
- `.memory-bank/states/state-machines-baseline.md`: baseline state-machine rules.
- `.memory-bank/testing/feature-gates.md`: per-feature minimum verification gates.

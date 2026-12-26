---
description: Требования (REQ-IDs) + traceability matrix (RTM).
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - doc/BRIEF.md
  - doc/EndpointMap.md
---
# Requirements

## Status Model
- Document `status`: `draft|active|deprecated|archived`.
- RTM `Lifecycle`: `planned|implemented|verified`.
- [.protocols/PRD-BOOTSTRAP/decision-log.md](../.protocols/PRD-BOOTSTRAP/decision-log.md): open questions that keep generated L2/L3 docs in `draft` where relevant.

## REQ List
- REQ-001: The product MUST run as a Telegram Mini App whose primary user screen is an interactive live map.
- REQ-002: The system MUST separate technical `Account` from in-world `Character` from the first version.
- REQ-003: Onboarding MUST require Telegram auth/session, character profile basics, gender, geo consent, starting status and initial `wanderer/provisional` skill state before normal product use.
- REQ-004: The map MUST show status beams and status text, not avatars, for nearby characters in the viewport.
- REQ-005: The map MUST show no more than `30` nearby characters per viewport and MUST use backend-authoritative visibility rules.
- REQ-006: The system MUST separate `display_location` for map rendering from `verified_location` for exact actions.
- REQ-007: Server-side geo validation MUST enforce freshness, accuracy, suspicious movement and maximum movement speed rules.
- REQ-008: Character statuses MUST include preset topic groups and a custom status gate requiring family membership or at least `7` friends.
- REQ-009: The system MUST support public glade conversations based on a computed `50 m` glade around active participants.
  - [GD-002 · Поляна](gdd/world/glade.md) задаёт радиус. При пересмотре § 6.4 PRD учесть [GD-003 · Охват беседы](gdd/social/conversation-propagation.md). В апрельском MVP достаточно одного участника, в новом замысле для распространения начавшейся беседы нужны двое рядом.
- REQ-010: The system MUST support one-to-one whisper conversations only within glade proximity and with privacy from normal users.
- REQ-011: The system MUST support districts as `GeoZone` records with persistent district chats and write access based on verified location.
- REQ-012: The system MUST support spots as `GeoZone` records and show only active `social` and `trash` spots to normal users in MVP.
- REQ-013: Friendship MUST require mutual public conversation progress and near-synchronous handshake-distance confirmation within `5 m`.
  - [GD-005 · Дружба](gdd/social/friendship.md) и [GD-004 · Рукопожатие](gdd/social/handshake.md) описывают знакомство и подтверждение связи. Требование касается её установления.
- REQ-014: Families MUST be created by `5` mutually established friends meeting location rules and MUST include elders, membership and leave flow.
- REQ-015: Family governance MUST support elder votes and block decisions when required council composition is invalid.
- REQ-016: Family congress chat MUST be accessible only to active family elders and keep history.
- REQ-017: Users MUST be able to report, block and unblock characters; moderation MUST have operational context and audit-sensitive access.
- REQ-018: Web Admin MUST support account/character review, roles, reports, blocks, geo-zone management, family review and admin-only character changes.
- REQ-019: MVP MUST include local mini-game foundation models and room/session flows without full gameplay or rewards.
- REQ-020: Telegram bot notifications MUST exist for minimal critical categories, with exact notification list left as an open detailed spec item.
- REQ-021: Important mutations MUST use `operation_id` for idempotency and emit domain events through `OutboxEvent`.
- REQ-022: Realtime updates MUST use SSE through a `RealtimePublisher` boundary with reconnect/resync behavior.
- REQ-023: API errors MUST use the common error envelope and stable error codes.
- REQ-024: Sensitive location and auth payloads MUST NOT be written to application logs; location/report retention MUST follow MVP defaults.
- REQ-025: Character settings MUST support active location intervals `3/5/10/15 sec`, default `10 sec`, background target `300 sec`, and offline marker visibility `5-60 min` with default `5 min`.
  - [GD-001 · Присутствие](gdd/world/presence.md) описывает вход и выход из мира. Срок показа последней отметки офлайн-персонажа на карте — отдельное свойство MVP.
- REQ-026: Admin chat history/search MUST be specified as a case/admin-scoped, audited and retention-aware capability before implementation of `/admin/chat-search`.
- REQ-027: Security/platform contracts MUST define Telegram auth validation, RBAC, retention, idempotency semantics, outbox/SSE payload allowlists and error anti-leak rules before implementation.

## Out Of Scope
- Resource extraction, resource economy and production buildings.
- Inventory, items, crafting, hand-to-hand exchange and logistics.
- Full mini-game gameplay and reward/dataset mechanics.
- Advanced reputation, ranks, NPU and paid monetization.
- Microservices, Redis, queues and external event brokers for MVP.

## Traceability (RTM)
| REQ | Epic | Test | Lifecycle |
|---|---|---|---|
| REQ-001 | EP-001 | e2e: mini app opens map first | planned |
| REQ-002 | EP-001 | integration: account/character creation | planned |
| REQ-003 | EP-001 | e2e: onboarding cannot skip required steps; integration: initial wanderer/provisional state | planned |
| REQ-004 | EP-001 | e2e: map renders beams not avatars | planned |
| REQ-005 | EP-001 | integration: map viewport limit and density | planned |
| REQ-006 | EP-001 | unit/integration: display vs verified location rules | planned |
| REQ-007 | EP-001 | unit: location anti-cheat decisions | planned |
| REQ-008 | EP-001 | e2e: preset/custom status gate | planned |
| REQ-009 | EP-002 | integration: glade visibility and participation | planned |
| REQ-010 | EP-002 | integration: whisper proximity and access | planned |
| REQ-011 | EP-002 | integration: district write access by verified location | planned |
| REQ-012 | EP-001 | e2e: social/trash spots visible, other types hidden | planned |
| REQ-013 | EP-003 | integration: friendship progress and handshake | planned |
| REQ-014 | EP-004 | integration: founder full-mesh and location checks | planned |
| REQ-015 | EP-004 | unit/integration: family vote state rules | planned |
| REQ-016 | EP-004 | integration: congress access control | verified |
| REQ-017 | EP-005 | integration: reports, blocks and moderator context | planned |
| REQ-018 | EP-001, EP-005 | e2e: admin geo/roles/report/family-review operations | planned |
| REQ-019 | EP-005 | integration: mini-game room/session foundation | planned |
| REQ-020 | EP-005 | integration: Telegram webhook/notification categories | planned |
| REQ-021 | EP-001..EP-005 | integration: operation idempotency and outbox | planned |
| REQ-022 | EP-001..EP-005 | integration: SSE reconnect/resync | planned |
| REQ-023 | EP-001..EP-005 | contract: API error envelope | planned |
| REQ-024 | EP-001, EP-005 | security: sensitive logging and retention checks | planned |
| REQ-025 | EP-001 | integration: character settings defaults and allowed ranges | planned |
| REQ-026 | EP-002, EP-005 | contract/security: admin chat search scope, audit and retention | planned |
| REQ-027 | EP-001..EP-005 | contract: security-and-platform checklist before implementation | planned |

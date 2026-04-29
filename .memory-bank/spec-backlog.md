---
description: Backlog недостающих спецификаций перед безопасной декомпозицией всех FT в implementation tasks.
status: active
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
  - doc/ARCHITECTURE.md
---
# Spec Backlog

## Purpose
Этот документ фиксирует, каких спецификаций не хватает, чтобы выполнять будущие `TASK-*` без догадок и без расширения scope во время реализации.

## P0: Needed Before Broad `/prd-to-tasks`
- [.memory-bank/architecture/slice-boundaries.md](architecture/slice-boundaries.md): ownership, contours, dependencies and allowed cross-slice calls.
- [.memory-bank/contracts/api-contract.md](contracts/api-contract.md): endpoint/DTO/error/validation contract rules.
- [.memory-bank/contracts/mutation-contract.md](contracts/mutation-contract.md): endpoint-level `operation_id`, idempotency and `OutboxEvent` matrix.
- [.memory-bank/contracts/data-model-contract.md](contracts/data-model-contract.md): persistence ownership and cross-slice data boundaries.
- [.memory-bank/testing/feature-gates.md](testing/feature-gates.md): minimum gates per feature before marking a task done.

## P1: Needed Before Implementing Specific Feature Groups
- Detailed DTO schemas for every EndpointMap DTO group.
- Individual state specs split from [.memory-bank/states/state-machines-baseline.md](states/state-machines-baseline.md): LocationState, GladeChat, FriendshipRequest, FamilyVote, Report.
- UI interaction specs for map-first screen, glade chat overlay, whisper, congress/voting and admin geo UI.
- Admin chat search detailed spec: closed for MVP by [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md) and [.memory-bank/runbooks/moderation-case-access.md](runbooks/moderation-case-access.md); admin retained-chat search/read may proceed with approved reason/query/context/redaction/audit rules, while moderator read stays report/case-grant-only.
- Telegram/WebView background location research note or ADR.
- Detailed JSON schema files for each `EventPayloadSpec` after concrete event-producing implementation tasks select DTO serializers.

## P2: Useful Before Later Waves
- Performance budgets for map viewport, SSE stream, chat history search and PostGIS queries.
- Accessibility/mobile ergonomics specs for map overlays and chat panels.
- Observability spec: trace ids, metrics, audit dashboards and incident indicators.
- Seed-data spec for system family `Государство`, status topics, preset statuses and initial geo objects.

## Closed / Reframed Gaps
- TASK-W0-006 plus `TASK-ADMIN-CHAT-SEARCH-DECISION`: P1 admin chat search gap is closed for MVP. Admin can search/read retained `glade`, `whisper`, `district` and `congress` chats through approved reason/query/context/redaction/audit rules; moderator read remains report/case-grant-only.
- TASK-W0-007: P1 Telegram notification matrix gap is closed for MVP. Only `service_moderation` and explicit `critical_social` triggers in [.memory-bank/features/FT-015-telegram-notifications.md](features/FT-015-telegram-notifications.md) and [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md) are implementation-ready; unknown categories/triggers must not send Telegram notifications.
- TASK-W0-008: P1 per-event SSE/outbox allowlist and topic-authorization gap is reframed as an initial `EventPayloadSpec` contract in [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md). Event-producing tasks can proceed only when they name an existing row or add a narrower approved row; exact serializer JSON schemas remain a later implementation-level detail.
- TASK-W0-009: P1 family meet-in-one-place threshold gap is closed for MVP in [.memory-bank/features/FT-009-family-foundation.md](features/FT-009-family-foundation.md). Family creation implementation must enforce backend `verified_location` only, freshness <= `10 sec`, accuracy <= `25 m`, pairwise founder distance <= `25 m`, non-suspicious location state and one `30 sec` synchronization window.

## Current Recommendation
Перед генерацией задач по любой FT сначала проверить, есть ли для нее:
- owning slice: [.memory-bank/architecture/slice-boundaries.md](architecture/slice-boundaries.md): ownership, contours, dependencies and allowed cross-slice calls.
- endpoint/DTO rules: [.memory-bank/contracts/api-contract.md](contracts/api-contract.md): endpoint/DTO/error/validation contract rules.
- mutation/idempotency rules: [.memory-bank/contracts/mutation-contract.md](contracts/mutation-contract.md): endpoint-level `operation_id`, idempotency and `OutboxEvent` matrix.
- data ownership: [.memory-bank/contracts/data-model-contract.md](contracts/data-model-contract.md): persistence ownership and cross-slice data boundaries.
- feature gates: [.memory-bank/testing/feature-gates.md](testing/feature-gates.md): minimum gates per feature before marking a task done.

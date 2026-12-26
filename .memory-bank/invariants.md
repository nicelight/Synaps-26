---
description: Глобальные инварианты и запреты проекта (MUST/NEVER).
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - doc/BRIEF.md
  - .memory-bank/glossary.md
---
# Invariants

## MUST
- Backend MUST be authoritative for geo rules, visibility, chat access and precise actions.
- `Account` and `Character` MUST remain separate domain concepts.
- `display_location` MUST be separate from `verified_location`.
- Glade MUST be computed from a character's current `verified_location`; it MUST NOT be stored as `GeoZone`.
- Districts and spots MUST use `GeoZone`.
- Important mutations MUST use `operation_id` and idempotent handling.
- Domain events MUST be recorded through `OutboxEvent` in the same transaction as the state change.
- Realtime delivery MUST stay behind `RealtimePublisher`.
- Sensitive admin/moderator access MUST be audited.

## NEVER
- NEVER put exact location payloads, Telegram `initData`, provider secrets or sensitive auth payloads into application logs.
- NEVER use client-side map calculations as authority for exact actions.
- NEVER implement Redis, external queues, brokers or microservices as MVP defaults without explicit ADR.
- NEVER use avatars as map markers in MVP; the map uses beams.
- NEVER treat `Handshake distance` as the same concept as `Glade`.

## Notes
- Ссылайся на этот файл из архитектурных, контрактных и execution docs, если правило является cross-cutting.

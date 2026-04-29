---
description: EP-005 Operations, realtime and extension foundations: safety, admin, mini-games, notifications and SSE.
status: draft
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# EP-005 Operations Realtime Extensions

## Value
Закрыть безопасность, операционную поддержку и технические контуры, без которых гео-социальный MVP нельзя безопасно запустить.

## Success Metrics
- Users can report, block and unblock characters.
- Moderators/admins have auditable operational tools.
- SSE provides realtime updates with reconnect/resync.
- Mini-game and Telegram notification foundations exist without overbuilding.

## Acceptance Criteria
- Reports include target and description where available.
- Admin can manage geo zones, roles, reports, blocks and special character properties.
- Mini-game room/session foundation uses `verified_location` and trust warnings.
- SSE reconnects by cursor and triggers resync when cursor is too old.

## Features
- [.memory-bank/features/FT-012-moderation-and-safety.md](../features/FT-012-moderation-and-safety.md): reports, blocks and case-bound moderation context.
- [.memory-bank/features/FT-013-admin-geo-and-roles.md](../features/FT-013-admin-geo-and-roles.md): admin geo, roles and character admin changes.
- [.memory-bank/features/FT-014-local-minigame-foundation.md](../features/FT-014-local-minigame-foundation.md): room/session foundation and trust warnings.
- [.memory-bank/features/FT-015-telegram-notifications.md](../features/FT-015-telegram-notifications.md): Telegram webhook and notification categories.
- [.memory-bank/features/FT-016-realtime-sse.md](../features/FT-016-realtime-sse.md): SSE subscriptions and publisher boundary.

## Constraints / Invariants
- Important mutations use `operation_id`.
- Sensitive admin and moderator actions must be audited.
- Redis, queues and brokers are out of MVP scope.

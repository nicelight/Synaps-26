---
description: "EP-005 Operations, realtime and extension foundations: safety, admin, mini-games, notifications and SSE."
status: draft
source_of_truth:
  - .memory-bank/prd.md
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

## Constraints / Invariants
- Important mutations use `operation_id`.
- Sensitive admin and moderator actions must be audited.
- Redis, queues and brokers are out of MVP scope.

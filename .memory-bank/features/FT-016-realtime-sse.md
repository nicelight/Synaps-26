---
description: FT-016 Realtime SSE subscriptions and publisher boundary.
status: draft
epic: EP-005
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# FT-016 Realtime SSE

## Source Note
FT-016 is extracted from `doc/EndpointMap.md` section 15 and PRD realtime/NFR sections, not from the 15-item vertical-slice list in PRD section 15.

## Use Cases
- Client opens SSE stream and receives map/chat/social events.
- Client reconnects with last event id cursor.
- Client updates realtime map subscription viewport.

## Acceptance Criteria
- Realtime uses `SSE` in MVP and is hidden behind `RealtimePublisher`.
- Business rules do not live in transport layer.
- Client reconnects with last received `event_id`.
- Public `SseEventEnvelope` fields are `event_id`, `event_type`, `topic_key`, `payload`, `created_at` and optional `revision`; event payload `occurred_at` remains payload-specific, not the envelope timestamp.
- Expired cursor returns resync-required behavior and client reloads current state via query endpoints.
- Redis, queues and external brokers are not used in MVP.
- Every emitted event type MUST have a per-event payload allowlist and topic authorization test before implementation; absent allowlist means the event-producing task is not `ready`.

## Edge Cases & Failure Modes
- Unauthenticated SSE request: reject.
- Cursor too old: trigger resync.
- Invalid realtime viewport: reject.

## Verification Targets
- Endpoint map: `/realtime/sse?cursor={event_id}`, `/realtime/map-viewport`.
- Event groups: `character.*`, `map.*`, `glade_chat.*`, `whisper.*`, `district_chat.*`, `friendship.*`, `family.*`, `congress.*`, `report.*`, `mini_game.*`.

## Test Strategy Pointers
- Integration tests for SSE reconnect and resync.
- Contract tests for `SseEventEnvelope`.
- Contract tests for per-event payload allowlists, forbidden fields and topic authorization.

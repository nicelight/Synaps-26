---
description: "ADR-002: использовать HTTP commands, SSE realtime и PostgreSQL OutboxEvent в MVP."
status: active
---
# ADR-002 HTTP SSE Outbox

## Decision
Commands use HTTP, realtime delivery uses SSE behind `RealtimePublisher`, and domain events are persisted as PostgreSQL `OutboxEvent` records in the same transaction as state changes.

## Rationale
- HTTP + SSE is sufficient for MVP realtime needs and simpler than WebSocket-first design.
- `RealtimePublisher` keeps transport out of domain logic.
- PostgreSQL outbox avoids adding Redis/brokers before there is proven need.

## Consequences
- SSE payloads require allowlists and subscriber authorization.
- Clients must support reconnect with cursor and resync when cursor expires.
- Future WebSocket migration remains possible behind the realtime port.

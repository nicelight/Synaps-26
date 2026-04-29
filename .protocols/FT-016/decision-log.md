---
description: Decision log for FT-016 decomposition.
status: active
---
# FT-016 Decision Log

- Decision: Realtime SSE is a platform/integration capability, not a product domain slice.
- Decision: No Redis, queues or brokers in MVP; PostgreSQL outbox is the durable event source.
- Blocker: Per-event payload allowlists and topic authorization tests gate event-producing implementation.

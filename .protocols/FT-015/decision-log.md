---
description: Decision log for FT-015 decomposition.
status: active
---
# FT-015 Decision Log

- Decision: Telegram webhook handling and outbound notification dispatch belong to `telegram-notifications`.
- Decision: Product slices decide domain events; Telegram notifications react to safe outbox payloads.
- Blocker: Notification matrix must define triggers, recipients, payloads, rate limits and opt-outs.
- Decision: `TASK-W0-007` closes the MVP notification matrix with only `service_moderation` and explicit `critical_social` rows. Broad standalone `family`, `friendship`, marketing, engagement, proximity, chat-message and map-presence notifications remain out of scope until a future spec change.

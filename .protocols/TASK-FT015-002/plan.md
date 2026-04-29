---
description: Execution plan for TASK-FT015-002.
status: active
---
# TASK-FT015-002 Plan

## Scope
- Tighten Telegram webhook DTO validation to require a numeric safe-integer `update_id`.
- Keep errors public-safe and leak-free.
- Add update id dedup/idempotency before dispatch.
- Provide a minimal no-op dispatch boundary so tests can prove valid updates dispatch once and duplicates/old updates do not dispatch.

## Out Of Scope
- Real outbound Telegram Bot API calls.
- Full notification matrix delivery, rate-limit persistence or recipient opt-out storage.
- Cross-slice product decisions or new domain events.

## Verification Targets
- Missing `update_id` rejected.
- Nonnumeric `update_id` rejected.
- Duplicate and old `update_id` ACK without duplicate dispatch.
- Valid `update_id` dispatches exactly once.
- `npm run lint`, `npm run typecheck`, `npm test`.

---
description: Handoff for TASK-FT007-001 District Chat Domain.
status: active
---
# TASK-FT007-001 Handoff

## Current State
- Red verification semantic-fail is fixed in-place for `TASK-FT007-001` scope.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run db:verify` passed.

## Changed Scope
- Added domain/infrastructure/migration/test support only.
- Added DB guard and migration ownership metadata/docs for the red-fix only.
- Did not add write endpoint, UI, auth/session or realtime.

## Notes For Next Tasks
- `TASK-FT007-002` must add write access using verified-location containment and idempotency/outbox rules.
- Current task intentionally provides no endpoint, no auth/session wiring and no realtime publisher.

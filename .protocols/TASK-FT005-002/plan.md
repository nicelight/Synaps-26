# TASK-FT005-002 Plan

## Acceptance Targets
- First message joins/activates the sender as participant.
- Text message limit is `4096` characters.
- Media TTL is represented as a `5 minutes` contract.
- Inactive chat starts close prompt after `5 minutes`; closes after `1 minute` without response.
- Pin limit is `5` per player.
- Send message uses `operation_id` idempotency semantics.
- Glade outbox drafts follow `glade_chat.*` EventPayloadSpec and forbidden payload checks.

## Steps
1. Inspect existing `glade-chat`, `map-presence`, platform outbox and tests.
2. Add minimal domain/application contracts for messages, lifecycle, pins and idempotent send.
3. Add or reuse outbox payload safety helper for `glade_chat.*` event drafts.
4. Add unit/integration/contract tests in `tests/**` matching existing harness patterns.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
6. Update `.memory-bank/` navigation/baseline/changelog and backlog statuses only after PASS.

---
description: Execution plan for TASK-FT011-001 Congress Chat Access And Messages.
status: active
---
# TASK-FT011-001 Plan

## Plan
1. Create `congress-chat` domain model for persistent family congress chat and member-only message access.
2. Add application send/read contracts with actor-scoped `operation_id` idempotency and safe `congress.message_sent` outbox draft.
3. Add congress-owned DB migration for `congress_chats` and `congress_chat_messages` if no existing schema exists.
4. Add unit, integration, event-contract and migration tests.
5. Run required gates: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run db:verify` if migration changed.
6. On PASS, update reports, backlog counts/status and Memory Bank changelog/baseline.

## Acceptance Basis
- REQ-016: family congress chat only for active family members and retained history.
- REQ-021: message send requires `operation_id`, idempotency and safe outbox event.
- FT-011 AC: active member access, no-family denial, leave revocation, retained history.
- Security contract: participant/member-only content; staff access excluded from this task.
- EventPayloadSpec: `congress.*` / `congress.message_sent` with active family member topic authorization.

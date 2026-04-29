---
description: Autonomous backlog router, scheduler status and wave links for Synaps MVP.
status: draft
---
# Backlog

## Conventions
- Execute only `Status: ready` cards.
- Keep dependent implementation cards `planned` or `blocked` until prerequisites are done.
- Operational evidence goes to `.tasks/TASK-<ID>/`.
- Memory Bank updates remain Docs First after each meaningful implementation task.
- Detailed task cards live in wave-scoped backlog files linked below; this file is the queue entrypoint.

## Scheduler Status
- ready: 0
- planned: 0
- blocked: 0
- done: 59
- failed: 0
- in_progress: 0
- source: `TASK-AUTONOMOUS-SCHEDULER-REFRESH-11`; all wave task cards are `done`. `TASK-FT015-002` has implementation, red-fix and red-verification R2 `semantic-pass` evidence for numeric own `update_id`, safe invalid-payload errors and duplicate/old update idempotent ACK before dispatch.

## Wave Routers
- [.memory-bank/tasks/backlog-w0.md](backlog-w0.md): W0 foundation/prerequisite task cards; W0 implementation prerequisites are `done`, including the `TASK-W0-010` cookie-session unblocker.
- [.memory-bank/tasks/backlog-w1.md](backlog-w1.md): W1 account/onboarding, map, status and geo task cards.
- [.memory-bank/tasks/backlog-w2.md](backlog-w2.md): W2 chat, friendship, family and congress task cards.
- [.memory-bank/tasks/backlog-w3.md](backlog-w3.md): W3 moderation, admin, mini-game, Telegram notification and realtime task cards.

## Ready Queue
- None

## In Progress
- None



## Explicit Blockers
- None for current implementation scheduler state.
- Admin/moderator chat access blocker is resolved by `TASK-ADMIN-CHAT-SEARCH-DECISION` and implemented for the admin search foundation by `TASK-FT013-004`: admin can search/read retained `glade`, `whisper`, `district` and `congress` content through constrained audited admin search; moderator read remains report/case-grant-only.
- Production Telegram WebView cookie round-trip evidence for `TASK-W0-010` is a residual deployment-readiness risk, not an implementation scheduler blocker under the accepted HTTP-only cookie session default.
- `TASK-FT010-002`/`TASK-FT010-003` drift is resolved only for scheduler hygiene: UI acceptance is done, backend command/domain/audit coverage is credited to `TASK-FT010-001`, and no audit/downstream task is promoted from that drift without its own acceptance evidence or explicit split.
- `TASK-FT015-002` Telegram Update DTO/`update_id` blocker is resolved by the user decision, implementation, red-fix and R2 semantic-pass evidence; durable Bot API delivery/idempotency remains future outbound-delivery scope, not a current scheduler blocker.

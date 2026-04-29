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
- blocked: 5
- done: 54
- failed: 0
- in_progress: 0
- source: `TASK-AUTONOMOUS-SCHEDULER-REFRESH-09`; scheduler refreshed from PASS/red-verification evidence for `TASK-W0-010`, `TASK-FT001-003`, `TASK-FT012-001/002/003`, `TASK-FT013-001/002/003` and `TASK-FT016-001/002/003`.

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
- `TASK-FT015-002` remains blocked until the Telegram Update DTO/`update_id` validation precondition from `TASK-FT015-001` red verification is resolved before outbound dispatch wiring.
- `TASK-FT005-004`, `TASK-FT006-003`, `TASK-FT011-002` and `TASK-FT013-004` remain blocked by explicit approved-scope/case-grant operational access gates; broad `/admin/chat-search` remains unimplemented and must not be promoted from dependency closure alone.
- Production Telegram WebView cookie round-trip evidence for `TASK-W0-010` is a residual deployment-readiness risk, not an implementation scheduler blocker under the accepted HTTP-only cookie session default.
- `TASK-FT010-002`/`TASK-FT010-003` drift is resolved only for scheduler hygiene: UI acceptance is done, backend command/domain/audit coverage is credited to `TASK-FT010-001`, and no audit/downstream task is promoted from that drift without its own acceptance evidence or explicit split.

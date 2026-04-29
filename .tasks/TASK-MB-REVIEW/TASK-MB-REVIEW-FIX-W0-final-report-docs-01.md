---
description: Minimal P1 fix pass after W0 Memory Bank review rejects.
status: final
task_id: TASK-MB-REVIEW-FIX-W0
---
# TASK-MB-REVIEW-FIX-W0 Final Report

## Scope
- Fixed P1 blockers from W0 review reports `S-01-W0`, `S-03-W0`, `S-04-W0` and `S-05-W0`.
- Preserved existing backlog task-card content by moving it into wave-scoped files and applying only targeted status/dependency changes.

## Fixes
- Backlog router/status now lives in `.memory-bank/tasks/backlog.md`; task cards live in `backlog-w0.md` through `backlog-w3.md`.
- Added `TASK-W0-010` as the explicit Telegram WebView cookie round-trip evidence gate for `TASK-FT001-001`.
- Blocked `TASK-FT012-001`, `TASK-FT013-001` and `TASK-FT016-001` behind implemented auth/session/account foundation dependencies.
- Moved `TASK-FT015-001` to `ready` because no remaining blocker is modeled.
- Updated `doc/EndpointMap.md` so whisper/congress normal reads are participant/member-only and staff chat search/context reads are case/grant-scoped.
- Added `.memory-bank/tasks/plans/index.md` and navigation links.

## Queue Counts
- ready: 5
- planned: 26
- blocked: 19
- done: 9
- failed: 0

## Remaining Blockers
- `TASK-FT001-001` remains blocked until `TASK-W0-010` records cookie evidence or a replacement ADR is approved.
- Runtime tasks depending on auth/session/account remain blocked until the foundation is implemented.

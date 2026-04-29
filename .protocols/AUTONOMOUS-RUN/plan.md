---
description: План полного автономного прогона PRD -> FT -> TASKs -> execute/verify/review.
status: active
---
# Autonomous Run Plan

## Metadata
- Date: 2026-04-28
- Mode: unattended autonomous run
- PRD source: `doc/PRD.md`
- Executor availability: `codex` available, `claude` unavailable
- Existing implementation code: detected by `/map-codebase`; see `.memory-bank/architecture/codebase-baseline.md`.

## Scope
- Intake existing PRD and Memory Bank specifications.
- Ensure L1-L3 spec layer is present and consistent enough for task generation.
- Decompose all features into task cards.
- Execute ready tasks only after review approval.
- Run verification, MB sync and wave/final review gates before terminal success.

## Initial Queue Strategy
- Use `.memory-bank/tasks/backlog.md` as canonical task-card queue when present or generated.
- Prefer sequential execution until tasks prove independent by dependency and touched-file metadata.
- Use `codex` as the only available execution engine.

## Failure Budgets
- max_retries_per_task: 2
- max_consecutive_failures: 3
- max_open_blockers: 3
- max_files_changed_per_task: 20

## Current Phase
- Phase: recovered from `TASK-W0-002` verification failure; brownfield baseline mapping completed and scheduler can continue from ready queue.

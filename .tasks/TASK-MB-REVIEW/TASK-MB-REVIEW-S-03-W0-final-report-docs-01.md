# TASK-MB-REVIEW S-03-W0 Plan/Backlog Review

## Scope
- Stage: `S-03-W0`.
- Focus: fresh-context plan/backlog review after W0 autonomous wave.
- Reviewed artifacts: `AGENTS.md`, `.tasks/TASK-MB-REVIEW/REQUEST.md`, `.memory-bank/tasks/backlog.md`, `.protocols/AUTONOMOUS-RUN/status.md`, `.memory-bank/testing/index.md`, `.memory-bank/testing/feature-gates.md`, W0 task reports under `.tasks/TASK-W0-001/` through `.tasks/TASK-W0-009/`, `ADR-004`, and FT-001/FT-015 decision/implementation notes.

## Checklist
- Task-card required fields: PASS. Concrete backlog cards include `Status`, `Wave`, `Feature`, `REQs`, `Depends on`, `Touched files`, `Tests`, `Verify`, and `Docs`.
- Ready-state safety: PASS for currently ready cards. The 7 `Status: ready` cards depend only on completed W0 prerequisites or no unfinished task dependency.
- W0 completion evidence: PASS with caveat. W0 reports show PASS evidence for `TASK-W0-001` through `TASK-W0-009`; `TASK-W0-006` has a combined implementation/final report rather than a separate verify report, but it includes gate evidence and verdict.
- Testing basis: PASS. `.memory-bank/testing/index.md` and `.memory-bank/testing/feature-gates.md` define global gates, per-feature gates, event payload contract gates and evidence location.
- Dependency updates after W0: FAIL. At least two post-W0 dependency states are not autonomous-safe enough.

## Findings

### P1: `TASK-FT015-001` remains `planned` even though its only listed dependency is done
- Evidence: `.memory-bank/tasks/backlog.md` lines 657-667 list `TASK-FT015-001` as `Status: planned` with `Depends on: TASK-W0-001`.
- Evidence: `.memory-bank/tasks/backlog.md` lines 15-25 mark `TASK-W0-001` as `done`.
- Evidence: `.protocols/AUTONOMOUS-RUN/status.md` lines 25-31 reports `ready: 7` after `TASK-W0-009`, so this card is not counted as ready.
- Why it matters: the backlog convention says autonomous execution should run only `Status: ready` cards. A dependency-free/unblocked runtime foundation task left `planned` can be skipped indefinitely by the scheduler.
- Required fix: either mark `TASK-FT015-001` `ready` or add an explicit remaining dependency/blocker that explains why webhook foundation is not implementation-ready.

### P1: `TASK-FT001-001` has a hidden blocker not represented as a dependency/task
- Evidence: `.memory-bank/tasks/backlog.md` lines 125-135 list `TASK-FT001-001` as `Status: blocked` with only `TASK-W0-001` and `TASK-W0-004` dependencies.
- Evidence: `.memory-bank/tasks/backlog.md` lines 15-25 and 51-61 mark both listed dependencies `done`.
- Evidence: `ADR-004` says `TASK-FT001-001` can implement cookie-first auth only after Telegram WebView cookie round-trip evidence, and `.protocols/FT-001/decision-log.md` keeps that as a gate.
- Why it matters: the blocked state is semantically justified, but the backlog does not model the remaining cookie-evidence gate as a concrete dependency, task, or explicit blocker field. Autonomous continuation can therefore stall later FT-001 work without a schedulable path to unblock auth.
- Required fix: add a concrete prerequisite task for cookie round-trip evidence/replacement ADR, add it to `Depends on`, or update the task card with an explicit blocker and scheduler rule for when it can move to `ready`.

## Non-Blocking Observations
- `TASK-W0-006` lacks a separate `S-VERIFY` artifact, but `.tasks/TASK-W0-006/TASK-W0-006-S-IMPL-final-report-docs-01.md` contains verification commands and PASS verdict. This is not blocking for this review, but future autonomous waves should keep stage naming consistent.
- Several downstream cards are `blocked` while their unfinished dependencies are merely `planned`. This is conservative rather than unsafe, but it reduces scheduler clarity. Prefer `planned` for dependency-waiting cards and reserve `blocked` for unresolved decisions, missing specs or external gates.
- Current ready set is safe to execute in isolation: `TASK-FT001-002`, `TASK-FT002-001`, `TASK-FT003-001`, `TASK-FT004-001`, `TASK-FT012-001`, `TASK-FT013-001`, and `TASK-FT016-001` have completed W0 dependencies.

## Autonomy Assessment
- The backlog should not be continued as a fully autonomous unattended queue until the two P1 dependency-state issues are fixed.
- Limited manual execution of the current 7 ready cards is possible, but that is weaker than the requested standard: safe autonomous continuation of the backlog after W0.

## Fix List
- Update `TASK-FT015-001` to `ready` or add an explicit blocker/dependency.
- Model the `TASK-FT001-001` cookie round-trip gate as a concrete backlog dependency or explicit blocker with unblock criteria.
- Refresh `.protocols/AUTONOMOUS-RUN/status.md` queue counts after the backlog state correction.

VERDICT: REJECT

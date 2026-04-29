---
description: Loaded context for TASK-W0-003 testing and e2e harness.
status: active
---
# TASK-W0-003 Context

## Task Card
- Source: `.memory-bank/tasks/backlog.md` / `TASK-W0-003`.
- Feature: `FT-001..FT-016`.
- REQs: `REQ-001..REQ-027`.
- Depends on: none.
- Touched files: `tests/**`, `playwright.config.*`, `vitest.config.*`, `backend/test-utils/**`.
- Verify: all empty harness gates produce deterministic PASS/FAIL.

## Normative Inputs
- `.memory-bank/commands/autonomous.md`: autonomous scheduler and verification loop.
- `.memory-bank/commands/execute.md`: task protocol, gates and MB-SYNC requirements.
- `.memory-bank/testing/index.md`: quality gates and current Node test baseline.
- `.memory-bank/testing/feature-gates.md`: global done gate and per-feature minimum gates.
- `.memory-bank/requirements.md`: full MVP REQ list.
- `doc/ARCHITECTURE.md`: modular monolith, task evidence and quality-gate rules.

## Fallback
- No richer task-specific implementation plan existed for W0 harness; used the task card plus testing docs and current codebase baseline.

## Micro-Check
- Owning slice: platform/testing foundation across all FT, no product slice ownership.
- Owning contour: internal developer/CI verification contour.
- Touched layers: test harness only; no product runtime layer.
- Shared extraction: not applicable; harness is a project-level quality gate, not shared business logic.

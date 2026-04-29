---
description: Request for Memory Bank review after PRD bootstrap.
status: active
---
# TASK-MB-REVIEW Request

## Scope
Review the Memory Bank after `/prd` bootstrap from:
- `doc/PRD.md`
- `doc/BRIEF.md`
- `doc/GLOSSARY.md`
- `doc/EndpointMap.md`

## Review Targets
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/`
- `.memory-bank/features/`
- `.memory-bank/testing/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/invariants.md`

## Blocking Concerns
- `doc/ARCHITECTURE.md` was absent at review start and has been added during the fix pass.
- Generated epics/features are intentionally `draft` because PRD open questions remain.
- No TASK decomposition should be expected from `/prd`; it belongs to `/prd-to-tasks FT-<NNN>`.

## Autonomous Run Review Scope 2026-04-28
- Mode: `/autonomous` post-PRD-intake review gate before `/prd-to-tasks --all`.
- Review report stage IDs: `S-01-AUTO-R1` through `S-05-AUTO-R1`.
- Existing task backlog may still be skeleton-only; S-03 should reject only if this blocks safe autonomous progression or if task-card conventions are insufficient for the upcoming decomposition.
- Batch implementation remains disallowed until this gate is `APPROVE` and task decomposition has produced ready task cards.

## W0 Wave Review Scope 2026-04-28
- Mode: `/autonomous` wave review after completing W0 prerequisite tasks `TASK-W0-001` through `TASK-W0-009`.
- Review report stage IDs: `S-01-W0` through `S-05-W0`.
- Review targets: Memory Bank, ADRs, contracts, backlog queue readiness, security/privacy specs and task artifacts after W0.
- Blocking concern: identify any P0/P1 issue that should stop transition from W0 prerequisites to W1/W3 runtime implementation tasks.
- Required verdict per reviewer: `APPROVE` or `REJECT`.

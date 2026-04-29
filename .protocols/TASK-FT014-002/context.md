---
description: Execution context for TASK-FT014-002 Mini-Game Room Lifecycle.
status: active
---
# TASK-FT014-002 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-014-local-minigame-foundation.md`
- `.memory-bank/tasks/plans/IMPL-FT-014.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/testing/feature-gates.md`

## Richer Inputs
- Task card exists in `.memory-bank/tasks/backlog-w3.md` with explicit touched files, tests and verification target.
- `IMPL-FT-014` names source artifacts and quality gates.
- Approved `EventPayloadSpec`: `mini_game.*` row in security/platform contract.

## Scope Decision
- Owning slice: `local-minigame-foundation`.
- Owning contour: User contour.
- Touched layers: `domain`, `application`, tests.
- Cross-slice reads: map-presence verified location inputs and geo-zones social spot facts are accepted as application boundary data only.
- No `shared` extraction: lifecycle state machine is mini-game-specific.

## Constraints
- Implement create/join/start/leave/cancel room lifecycle only.
- Use `verified_location` eligibility; never accept `display_location` for exact action eligibility.
- Enforce social spot rule for definitions requiring it.
- Implement `operation_id` idempotency behavior at application boundary.
- Do not implement UI, gameplay, rewards, resource economy, inventory, external services or datasets.

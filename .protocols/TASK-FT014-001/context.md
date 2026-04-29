---
description: Execution context for TASK-FT014-001 Mini-Game Foundation Models.
status: active
---
# TASK-FT014-001 Context

## Loaded Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-014-local-minigame-foundation.md`
- `.memory-bank/tasks/plans/IMPL-FT-014.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/tasks/plans/IMPL-FT-002.md`
- `.memory-bank/tasks/plans/IMPL-FT-004.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `.memory-bank/architecture/slice-boundaries.md`
- `.memory-bank/architecture/codebase-baseline.md`

## Richer Inputs
- Task card fields found: `Touched files`, `Tests`, `Verify`, `Docs`.
- IMPL plan fields found: `Source Artifacts`, `Goals`, `Steps`, `Expected Touched Files`, `Tests`, `Quality Gates`.
- Fallback used: feature acceptance criteria, EP-005, requirements RTM, contracts and state baseline.

## Scope
- Owning slice: `local-minigame-foundation`.
- Contour: User contour / Mini App future room flow foundation.
- Layers touched: `domain`, DB migrations, tests.
- Shared extraction: not justified; models and invariants are slice-owned and not repeated.
- Out of scope: room lifecycle commands, UI, gameplay, rewards, resources, inventory, datasets, external services, auth/session.

## Acceptance Basis
- REQ-019 and FT-014: models exist for definitions, rooms, sessions and participants.
- Foundation models must not contain gameplay, reward, resource, inventory or dataset fields.
- Location/geo references are explicit identifiers/contracts only; no display-location eligibility implementation in this task.

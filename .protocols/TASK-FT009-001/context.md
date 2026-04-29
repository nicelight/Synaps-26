---
description: Execution context for TASK-FT009-001 Family Creation Domain.
status: active
---
# TASK-FT009-001 Context

## Loaded Sources
- `AGENTS.md`: specs-first, Docs First, slice/contour/layer micro-check, no commit without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog state transitions, gates and MB-SYNC.
- `.memory-bank/spec-index.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`.
- `doc/ARCHITECTURE.md`: modular layered monolith, User contour, `family-foundation` slice ownership.
- `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w2.md`: TASK card is ready and scoped to family domain/migration/tests.
- `.memory-bank/features/FT-009-family-foundation.md`, `.memory-bank/tasks/plans/IMPL-FT-009.md`, `.memory-bank/epics/EP-004-families-governance.md`.
- `.memory-bank/features/FT-008-friendship.md`, `.memory-bank/tasks/plans/IMPL-FT-008.md`.
- `.memory-bank/features/FT-002-map-presence.md`, `.memory-bank/tasks/plans/IMPL-FT-002.md`.
- `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/contracts/api-contract.md`.
- `.memory-bank/states/state-machines-baseline.md`, `.memory-bank/testing/index.md`, `.memory-bank/testing/feature-gates.md`.

## Richer Inputs
- Source Artifacts: FT-009, EP-004, state machines baseline.
- Constraints/Invariants: exactly 5 founders; 10 friendship edges; verified-location only; freshness <= 10 sec; accuracy <= 25 m; non-suspicious/non-stale/non-denied; all pairwise distances <= 25 m; one 30 sec attempt window; all-or-nothing decision before persistence.
- Verification Targets: founder count/full mesh/name/tag/location/idempotency/outbox safety.
- EventPayloadSpec: existing `family.*` row in `security-and-platform.md`.

## Micro-Check
- Owning slice: `family-foundation`.
- Owning contour: User.
- Touched layers: domain, application, tests, migration only for family aggregate storage.
- Shared extraction: not justified; family creation rules remain local. Friendship/location are read inputs/contracts, not mutated.

## Scope Exclusions
- No UI.
- No persistence endpoints.
- No governance/congress.
- No auth/session.
- No admin operations.

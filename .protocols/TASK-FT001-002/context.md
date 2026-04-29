---
description: Execution context for TASK-FT001-002 Account Character Onboarding Domain.
status: active
---
# TASK-FT001-002 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `.memory-bank/tasks/plans/IMPL-FT-001.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `.memory-bank/architecture/codebase-baseline.md`
- `.memory-bank/architecture/slice-boundaries.md`

## Richer Inputs
- Task card exists in `.memory-bank/tasks/backlog-w1.md`.
- Source plan exists in `.memory-bank/tasks/plans/IMPL-FT-001.md`.
- Normative contracts exist for API, mutations/idempotency/outbox, data model and security/platform.

## Scope Boundary
- Owning slice: `account-and-character-onboarding`.
- Owning contour: User contour.
- Touched layers: `domain`, `application`, `infrastructure` via slice-owned DB migration; tests under unit/integration.
- Explicitly excluded: Telegram auth/session endpoint (`TASK-FT001-001`) and UI/e2e onboarding flow (`TASK-FT001-003`).
- Shared extraction: not justified; business rules remain local to the onboarding slice.

## Acceptance Basis
- REQ-002, REQ-003, REQ-021, REQ-023.
- FT-001 AC: Account/Character split, required onboarding fields, normal gender choices, `bot` admin/system only, first-day nickname/gender lock, gender-based avatar fallback, initial `wanderer/provisional` skill state.
- Mutation contract: important mutations need `operation_id`; onboarding events use existing `character.*` EventPayloadSpec.

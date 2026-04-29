---
description: Execution context for TASK-FT009-002 Family Invites And Leave Flow.
status: active
---
# TASK-FT009-002 Context

## Loaded Normative Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/epics/EP-004-families-governance.md`
- `.memory-bank/features/FT-009-family-foundation.md`
- `.memory-bank/tasks/plans/IMPL-FT-009.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `doc/EndpointMap.md`
- `doc/PRD.md`

## Task Card
- `TASK-FT009-002` status at start: `ready`.
- Scope: backend `family-foundation` domain/application/tests and migration if needed.
- Tests: invite permissions, `7` day leave request, cancel, completion, idempotency.

## Architecture Micro-Check
- Owning slice: `family-foundation`.
- Contour: User contour.
- Touched layers: domain, application, tests, DB migration metadata.
- Shared extraction: not justified; invite and leave lifecycle are family-foundation state-machine rules.
- EventPayloadSpec: existing `family.*` row covers `family.invite_created`, `family.member_joined`, `family.leave_requested`, `family.member_left` with safe fields only.

## Constraints
- No UI, governance vote, congress, auth/session or admin operations.
- Mutating commands require `operation_id` idempotency.
- Events must omit exact location proof, account/private data and other forbidden fields.

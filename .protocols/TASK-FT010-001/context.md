---
description: Execution context for TASK-FT010-001 Family Vote Domain.
status: active
---
# TASK-FT010-001 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-004-families-governance.md`
- `.memory-bank/features/FT-010-family-governance.md`
- `.memory-bank/tasks/plans/IMPL-FT-010.md`
- `.memory-bank/features/FT-009-family-foundation.md`
- `.memory-bank/tasks/plans/IMPL-FT-009.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- FT-009 family foundation domain/application/tests/migration implementation files.

## Richer Inputs
- Source Artifacts: `.memory-bank/features/FT-010-family-governance.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/states/state-machines-baseline.md`.
- Constraints: scope limited to `backend/src/slices/family-governance`, domain/application/tests and migration if needed; no UI, congress, admin operations, auth/session.
- Verification Targets: `4 of 5`, `3 of 5`, elder removal, blocked council thresholds, invalid council blocks new decisions, idempotent mutating operations, safe `family.*` events.

## Architecture Micro-Check
- Owning slice: `family-governance`.
- Owning contour: User contour with internal event contour for safe domain event drafts.
- Touched layers: `domain`, `application`, persistence migration, tests.
- Shared extraction: not justified; FamilyVote thresholds and council validity are slice-specific business rules.

## EventPayloadSpec
- Existing `family.*` row in `.memory-bank/contracts/security-and-platform.md` covers `family.vote_created`, `family.vote_cast`, `family.vote_approved`, `family.vote_rejected`.

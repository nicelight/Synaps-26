---
description: Execution context for TASK-FT006-001 Whisper Domain Rules.
status: active
---
# TASK-FT006-001 Context

## Loaded Instructions
- `AGENTS.md`: specs-first, minimal slice-scoped changes, no commits without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog status sync, gates, reports.

## Normative Inputs
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/features/FT-006-whisper-chat.md`
- `.memory-bank/tasks/plans/IMPL-FT-006.md`
- `.memory-bank/features/FT-005-glade-chat.md`
- `.memory-bank/tasks/plans/IMPL-FT-005.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `.memory-bank/architecture/slice-boundaries.md`

## Task Scope
- Owning slice: `whisper-chat`.
- Owning contour: User contour; moderator content access remains out of scope except deny-by-default contract shape if needed.
- Touched layers: `domain`, `application`, tests.
- Shared extraction: not justified; active whisper/proximity/public-chat exclusion are slice-specific business rules.

## Explicit Constraints
- Implement only `TASK-FT006-001`.
- No messaging, UI, moderator case access, persistence endpoint, or DB migration.
- Use clean exact-action evidence and glade eligibility contracts, not display location.
- Stable `WHISPER_ALREADY_ACTIVE` error required.

## Acceptance Basis
- Target must be in glade/proximity.
- Character can have only one active whisper.
- Whisper cannot combine with public glade chat per FT-006 AC.
- Participant-only content boundary exists as contract if content access is represented.

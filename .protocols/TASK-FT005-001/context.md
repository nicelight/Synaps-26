---
description: Execution context for TASK-FT005-001 Glade Visibility And Participants.
status: active
---
# TASK-FT005-001 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/features/FT-005-glade-chat.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/tasks/plans/IMPL-FT-005.md`
- `.memory-bank/architecture/codebase-baseline.md`
- `.memory-bank/architecture/slice-boundaries.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `.memory-bank/glossary.md`
- `.memory-bank/invariants.md`

## Richer Inputs
- Source Artifacts: FT-005 feature, IMPL-FT-005, security/data/API contracts, state-machine baseline, testing gates.
- Constraints: implement only `TASK-FT005-001`; scope is `backend/src/slices/glade-chat/domain/**`, `backend/src/slices/glade-chat/application/**` and tests.
- Invariants: `50 m` glade computed around active participants; visibility if user is in any participant glade; participants retain read access after leaving; first `5` participants after initiator are guards; leader is initiator; exact glade eligibility uses verified/explicit location evidence, never display location.
- Verification Targets: `50 m` visibility, participant retained access, leader/guard assignment, user in any participant glade can read, display-location evidence cannot authorize glade eligibility.

## Scope Boundary
- Owning slice: `glade-chat`.
- Owning contour: User contour.
- Touched layers: `domain`, `application`, tests and documentation/status artifacts.
- Shared extraction: not justified; glade policy remains local to `glade-chat`; existing `map-presence` distance/location types are reused as a read contract only.

## Fallback
- Rich task-card fields exist in `backlog-w2` plus feature/implementation plan; no fallback beyond classic AC/REQ basis needed.

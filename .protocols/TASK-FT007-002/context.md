---
description: Execution context for TASK-FT007-002 District Write Access.
status: active
---
# TASK-FT007-002 Context

## Task
- TASK-ID: `TASK-FT007-002`
- Feature: `FT-007 District Chat`
- Scope: `backend/src/slices/district-chat/application/**`, `backend/src/slices/district-chat/presentation/**`, `tests/district-chat/**` / district-chat integration contract tests.
- Excluded: UI, persistence migration changes, realtime transport, commits.

## Loaded Normative Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/features/FT-007-district-chat.md`
- `.memory-bank/tasks/plans/IMPL-FT-007.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/data-model-contract.md`
- Existing FT-007-001 domain/migration/code and tests.
- Existing FT-002 exact-action location evidence code in `map-presence`.
- Existing FT-004 geometry code and user spot exact-location patterns.
- Existing FT-005 glade message idempotency/outbox patterns.

## Rarer Inputs Found
- Task card has Source/Tests/Verify/Docs fields in `.memory-bank/tasks/backlog-w2.md`.
- Implementation plan exists as `.memory-bank/tasks/plans/IMPL-FT-007.md`.
- EventPayloadSpec exists for `district_chat.message_sent` in `.memory-bank/contracts/security-and-platform.md`.

## Architecture Micro-Check
- Owning slice: `district-chat`.
- Owning contour: User contour / Telegram Mini App backend API.
- Touched layers: `application`, `presentation`; tests under integration/event-contract coverage.
- Shared extraction: not justified. Write-access containment and district chat message command are district-chat business/application rules; generic platform helpers already exist for outbox contracts.

## Key Invariants
- Write access MUST use server-side `verifiedLocation`, not `displayLocation`.
- Exact-action evidence requires `locationState === "clean"` and `canAuthorizeExactActions === true`.
- Stale/suspicious/denied/outside/low-accuracy boundary cases must fail with stable public-safe error codes.
- `operation_id` is required and idempotent for district message send.
- `district_chat.message_sent` outbox payload must follow EventPayloadSpec and exclude location proof/exact coordinates.

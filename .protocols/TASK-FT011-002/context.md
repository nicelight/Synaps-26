---
description: Execution context for TASK-FT011-002.
status: active
---
# TASK-FT011-002 Context

## Loaded Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-004-families-governance.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-011-congress-chat.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/tasks/plans/IMPL-FT-011.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/runbooks/moderation-case-access.md`
- `.memory-bank/testing/feature-gates.md`
- `.tasks/TASK-FT013-004/*final-report*`
- `.tasks/TASK-FT012-003/*final-report*`

## Scope
- Owning slice: `congress-chat`.
- Contours: Admin, Moderator, User.
- Layers: infrastructure adapter plus security tests; Memory Bank/backlog/protocol updates.
- Shared decision: reuse existing common admin chat search and moderation case-grant foundations; no new shared abstraction.

## Rationale
- `TASK-FT013-004` created the common admin chat search foundation.
- Glade and whisper already added slice-owned adapters.
- Congress needed the same slice-owned adapter path so operational access is probable-working-state instead of only generic in-memory records.

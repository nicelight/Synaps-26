---
description: Execution context for TASK-FT006-003 whisper operational access.
status: active
---
# TASK-FT006-003 Context

## Loaded Normative Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-006-whisper-chat.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/tasks/plans/IMPL-FT-006.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/runbooks/moderation-case-access.md`
- `.tasks/TASK-FT013-004/*final-report*.md`
- `.tasks/TASK-FT012-003/*final-report*.md`

## Task Card
- Source: `.memory-bank/tasks/backlog-w2.md`, `TASK-FT006-003`.
- Richer fields found: dependencies, touched files, tests, verify and docs pointers.
- Fallback: feature/spec/contract basis from FT-006, FT-012, FT-013 and security runbook.

## Architecture Micro-Check
- Owning slice: `whisper-chat` for whisper-owned operational adapters.
- Owning contour: Admin search foundation remains `admin-geo-and-roles`; moderator context remains `moderation-and-safety` case-grant contour.
- Touched layers: `whisper-chat/infrastructure`, tests and Memory Bank/protocol docs.
- Shared extraction: not justified; adapter is slice-owned and plugs into existing contracts.

## Constraints
- Admin broad whisper search only through constrained audited `/admin/chat-search` foundation.
- Moderator broad whisper search denied; moderator content access only through report/case grant.
- Normal user whisper content remains participant-only.
- No break-glass expansion beyond existing decision docs.
- No raw media URL/body after TTL, raw exact location, auth/session data or public route bypass.

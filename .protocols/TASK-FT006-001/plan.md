---
description: Execution plan for TASK-FT006-001 Whisper Domain Rules.
status: active
---
# TASK-FT006-001 Plan

## Richer Inputs Found
- Task card in `.memory-bank/tasks/backlog-w2.md`.
- Implementation plan in `.memory-bank/tasks/plans/IMPL-FT-006.md`.
- Feature acceptance criteria in `.memory-bank/features/FT-006-whisper-chat.md`.
- Contracts for security, API, data ownership and mutation behavior.

## Fallback Used
- No endpoint DTO or persistence contract is needed because this task is domain/application-only.

## Steps
1. Create whisper domain rules for two participants, target glade eligibility, active whisper conflict and public glade conflict.
2. Create application use case with repository contracts for active whisper and public glade participation lookups.
3. Add unit/integration tests for proximity, one active whisper, public glade conflict and participant-only content boundary.
4. Run `npm run lint`, `npm run typecheck`, `npm test`.
5. Write task reports and update backlog status only after PASS.

## Verification Targets
- `WHISPER_TARGET_NOT_IN_GLADE`
- `WHISPER_ALREADY_ACTIVE`
- `WHISPER_PUBLIC_GLADE_CHAT_ACTIVE`
- `WHISPER_ACCESS_DENIED`

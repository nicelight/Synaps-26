---
description: Execution plan for TASK-FT013-004 admin chat search.
status: active
---
# TASK-FT013-004 Plan

## Plan
1. Add local admin chat search application contract with in-memory repository helper, validation, retention filtering, redaction, context window and audit draft.
2. Add presentation handler and route metadata for `/api/v1/admin/chat-search` with stable error envelope and audit-commit-before-return behavior.
3. Add minimal frontend-admin chat-search route/types adapter.
4. Add security/admin tests for RBAC, validation, case-insensitive search, context, redaction, retention, audit safety and audit-fail closed behavior.
5. Update backlog/protocol/changelog docs and run required gates.

## Subagent Execution
- Fresh subagent execution requested by user.
- Orchestrator will attempt `codex exec --ephemeral --full-auto`; if unavailable/fails, orchestrator continues and records evidence in `.tasks/TASK-FT013-004/`.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run db:verify` only if DB changed; no DB change is planned.

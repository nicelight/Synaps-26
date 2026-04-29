---
description: Execution plan for TASK-W0-006 admin chat access and search spec.
status: active
---
# TASK-W0-006 Plan

## Goals
- Keep strict MVP privacy defaults for chat and whisper content.
- Define approved operational access primitives: case grants, retention, redaction, audit and break-glass.
- Explicitly resolve broad `/admin/chat-search`: blocked by default except under narrow approved case/export scope.
- Close or reframe the P1 admin chat search spec gap.

## Steps
1. Move backlog task `ready -> in_progress`.
2. Update `.memory-bank/contracts/security-and-platform.md` with normative chat access/search contract.
3. Expand `.memory-bank/runbooks/moderation-case-access.md` with procedure, grants, retention, redaction, audit and break-glass.
4. Update `.memory-bank/spec-backlog.md`, `.memory-bank/changelog.md` and `.protocols/AUTONOMOUS-RUN/status.md`.
5. Add `.tasks/TASK-W0-006/` report and complete protocol files.
6. Run `npm run lint`, `npm run typecheck`, `npm test`.
7. If verification passes, move backlog `in_progress -> done`; otherwise mark `failed` and record blockers.

## Verification Basis
- Checklist review covers scope, retention, redaction, audit and case grants.
- Broad `/admin/chat-search` must remain blocked or have explicit approved scope.
- Deterministic local gates: `npm run lint`, `npm run typecheck`, `npm test`.

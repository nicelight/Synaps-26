---
description: Execution context for TASK-FT010-002 Family Governance UI.
status: active
---
# TASK-FT010-002 Context

## Scope
- User request is authoritative for this run: implement Family Governance UI only.
- Allowed files: `frontend/src/features/family-governance/**`, family UI integration if required, and e2e/static tests.
- Forbidden: backend changes, congress UI, admin, auth/session, direct geolocation, realtime.

## Loaded Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-004-families-governance.md`
- `.memory-bank/features/FT-010-family-governance.md`
- `.memory-bank/tasks/plans/IMPL-FT-010.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `doc/EndpointMap.md` family governance section
- `C:/Users/Acer/.config/opencode/skills/frontend-skill/GUIDE.md`

## Drift Note
- `.memory-bank/tasks/backlog-w2.md` currently names `TASK-FT010-002` as "Vote Commands And Audit" with backend scope.
- The user prompt explicitly re-scopes `TASK-FT010-002` to Family Governance UI and forbids backend changes.
- This execution follows the prompt scope and records the task-card mismatch as drift, without implementing backend work.

## Architecture Micro-Check
- Owning capability slice: `family-governance`.
- Owning contour: User contour, Telegram Mini App.
- Touched layers: frontend presentation/view-model and e2e/static tests.
- Shared extraction: not justified; UI contracts are local to the `family-governance` feature.

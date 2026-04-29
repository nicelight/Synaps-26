---
description: Implementation plan for FT-010 Family governance.
status: draft
---
# IMPL-FT-010 Family Governance

## Source Artifacts
- `.memory-bank/features/FT-010-family-governance.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/states/state-machines-baseline.md`

## Goals
- Implement elder votes, decision thresholds, blocked council behavior and auditable history.

## Steps
- Implement vote domain and thresholds.
- Add create-vote and cast-ballot endpoints with idempotency.
- Add UI for elders and blocked council state.

## Expected Touched Files
- `backend/src/slices/family-governance/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/family-governance/**`
- `tests/**`

## Tests
- Vote thresholds, blocked council, idempotent ballot and audit trail tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- `4 of 5` normal decisions pass and invalid council blocks new decisions.

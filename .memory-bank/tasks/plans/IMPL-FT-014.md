---
description: Implementation plan for FT-014 Local mini-game foundation.
status: draft
---
# IMPL-FT-014 Local Minigame Foundation

## Source Artifacts
- `.memory-bank/features/FT-014-local-minigame-foundation.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/contracts/data-model-contract.md`

## Goals
- Implement mini-game room/session foundation with verified-location eligibility and trust warnings.

## Steps
- Implement definition/room/session/participant models.
- Implement create/join/start/leave/cancel flow without gameplay.
- Add UI for rooms and trust warnings.

## Expected Touched Files
- `backend/src/slices/local-minigame-foundation/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/mini-games/**`
- `tests/**`

## Tests
- Room lifecycle, location/trust checks and no reward/gameplay leakage tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Restricted trust player sees warning and can still participate in MVP room flow.

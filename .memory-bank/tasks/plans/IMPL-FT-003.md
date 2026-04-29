---
description: Implementation plan for FT-003 Status selection.
status: draft
---
# IMPL-FT-003 Status Selection

## Source Artifacts
- `.memory-bank/features/FT-003-status-selection.md`
- `.memory-bank/requirements.md`
- `.memory-bank/contracts/mutation-contract.md`

## Goals
- Implement preset topics and custom status unlock by family membership or `7` friends.
- Publish safe status updates for map reflection.

## Steps
- Seed status topics/presets.
- Implement status gate and mutation endpoint.
- Add status picker UI and locked custom-status message.

## Expected Touched Files
- `backend/src/slices/status-selection/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/status/**`
- `tests/**`

## Tests
- Custom status gate unit tests, mutation/idempotency tests, e2e for preset and locked custom status.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`, status e2e.

## UAT Steps
- User without family and fewer than `7` friends cannot save custom status.
- Successful status change appears on map.

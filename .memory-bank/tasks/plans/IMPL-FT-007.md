---
description: Implementation plan for FT-007 District chat.
status: draft
---
# IMPL-FT-007 District Chat

## Source Artifacts
- `.memory-bank/features/FT-007-district-chat.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/testing/feature-gates.md`

## Goals
- Implement persistent district chat with write permission based on current verified district location.

## Steps
- Create DistrictChat persistence and query endpoints.
- Enforce verified-location containment for writes.
- Add UI for district chat alongside local chat modes.

## Expected Touched Files
- `backend/src/slices/district-chat/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/district-chat/**`
- `tests/**`

## Tests
- District containment, stale location denial and persistent history integration tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- User can write while inside district and loses write permission after leaving.

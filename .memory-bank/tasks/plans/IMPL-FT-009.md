---
description: Implementation plan for FT-009 Family foundation.
status: draft
---
# IMPL-FT-009 Family Foundation

## Source Artifacts
- `.memory-bank/features/FT-009-family-foundation.md`
- `.memory-bank/epics/EP-004-families-governance.md`
- `.memory-bank/states/state-machines-baseline.md`

## Goals
- Implement family creation by `5` full-mesh friends, membership, elders seed and `7` day leave flow.

## Steps
- Specify meet-in-one-place threshold.
- Implement family schema, validation and seed system family.
- Implement invites and leave request lifecycle.

## Expected Touched Files
- `backend/src/slices/family-foundation/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/family/**`
- `tests/**`

## Tests
- Founder full-mesh, name/tag validation, location checks and leave lifecycle tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Five mutual friends can create a white family when location rule passes.
- Leave request shows `7` day countdown and can be cancelled.

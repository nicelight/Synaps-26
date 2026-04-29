---
description: Implementation plan for FT-012 Moderation and safety.
status: draft
---
# IMPL-FT-012 Moderation And Safety

## Source Artifacts
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/runbooks/moderation-case-access.md`

## Goals
- Implement reports, blocks/unblocks and auditable moderator case context.

## Steps
- Implement report and block domain/persistence.
- Implement moderator report review and context grants.
- Integrate block graph with map visibility through a read contract.

## Expected Touched Files
- `backend/src/slices/moderation-and-safety/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/moderation/**`
- `tests/**`

## Tests
- Report lifecycle, block graph, context grant audit and self-block denial tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- User can report/block/unblock; moderator can view bounded report context with audit evidence.

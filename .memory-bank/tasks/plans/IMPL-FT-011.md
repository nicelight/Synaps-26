---
description: Implementation plan for FT-011 Congress chat.
status: draft
---
# IMPL-FT-011 Congress Chat

## Source Artifacts
- `.memory-bank/features/FT-011-congress-chat.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/testing/feature-gates.md`

## Goals
- Implement persistent family-only congress chat with access revoked on family leave.

## Steps
- Implement congress chat persistence and endpoints.
- Enforce active family membership access.
- Add congress UI.

## Expected Touched Files
- `backend/src/slices/congress-chat/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/congress-chat/**`
- `tests/**`

## Tests
- Membership access, leave revocation and non-member denial tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Family member can read/write congress; user without family is denied.

---
description: Implementation plan for FT-006 Whisper chat.
status: draft
---
# IMPL-FT-006 Whisper Chat

## Source Artifacts
- `.memory-bank/features/FT-006-whisper-chat.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/runbooks/moderation-case-access.md`

## Goals
- Implement private one-to-one whisper within glade proximity and auditable operational access.

## Steps
- Implement proximity and single-active-whisper domain rules.
- Implement participant-only messages and end flow.
- Integrate case-bound moderator access and preserve the separate admin chat search/read policy from the security contract.

## Expected Touched Files
- `backend/src/slices/whisper-chat/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/whisper-chat/**`
- `tests/**`

## Tests
- Proximity, single active whisper, participant-only access and moderator case-bound access tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- User cannot start a second active whisper.
- Nonparticipant cannot read whisper content.

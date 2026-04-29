---
description: Implementation plan for FT-005 Glade chat.
status: draft
---
# IMPL-FT-005 Glade Chat

## Source Artifacts
- `.memory-bank/features/FT-005-glade-chat.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/contracts/security-and-platform.md`

## Goals
- Implement local public conversation lifecycle, participants, leader/guards, media TTL and pin/close behavior.

## Steps
- Build visibility and participant lifecycle rules.
- Implement messaging, media TTL, prompt/close and pin/private/leader commands.
- Add translucent chat UI and map marker flow.

## Expected Touched Files
- `backend/src/slices/glade-chat/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/glade-chat/**`
- `tests/**`

## Tests
- Glade visibility, participant roles, message limit, media TTL, close prompt and marker e2e.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`, chat e2e.

## UAT Steps
- First public message is visible nearby; second reply creates conversation marker.
- Inactivity prompts initiator and closes after timeout if unanswered.

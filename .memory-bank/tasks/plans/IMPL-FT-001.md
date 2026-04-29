---
description: Implementation plan for FT-001 Account and Character onboarding.
status: draft
---
# IMPL-FT-001 Account And Character Onboarding

## Source Artifacts
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/requirements.md`
- `.memory-bank/contracts/security-and-platform.md`

## Goals
- Implement Telegram-authenticated onboarding with separate `Account` and `Character`.
- Enforce required gender, geo consent, avatar fallback, nickname rules, starting status and initial skill state.

## Steps
- Build auth/session boundary after W0 session decision.
- Add onboarding domain validations and persistence.
- Add Mini App onboarding screens and denial UX.

## Expected Touched Files
- `backend/src/slices/account-and-character-onboarding/**`
- `backend/src/platform/auth/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/onboarding/**`
- `tests/**`

## Tests
- Auth negative tests, Account/Character integration, nickname/gender lock unit tests, onboarding e2e.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`, onboarding e2e.

## UAT Steps
- New Telegram user cannot enter map without geo consent, gender and starting status.
- Missing avatar receives gender preset and new character has `wanderer/provisional` state.

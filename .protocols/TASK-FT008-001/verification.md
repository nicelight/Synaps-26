---
description: Verification evidence for TASK-FT008-001 Friendship Progress.
status: active
---
# TASK-FT008-001 Verification

## Status
- Verified locally.

## Required Gates
- `npm run lint` — PASS
- `npm run typecheck` — PASS
- `npm test` — PASS

## Evidence
- Unit tests: `tests/unit/friendship-domain.test.mjs` covers same public glade chat counters, `10` messages each, locked button before both counters pass, no cross-chat combining, non-public exclusions and dedupe.
- Integration tests: `tests/integration/friendship-progress-application.test.mjs` covers explicit glade-chat progress input adaptation and application reader boundary.

## Verdict
- PASS.

## Red Verification
- SEMANTIC_VERDICT: semantic-fail.
- Reason: `gladeMessageToFriendshipProgressInput()` unconditionally marks glade messages as `public_glade`, so private/non-public glade messages can be counted toward FT-008 friendship progress despite the spec requiring the same public glade chat only.
- Report: `.tasks/TASK-FT008-001/TASK-FT008-001-S-RED-VERIFY-final-report-code-01.md`.

## Red Verification R2
- SEMANTIC_VERDICT: pass.
- Reason: after semantic-fix, `gladeMessageToFriendshipProgressInput()` requires explicit `isPublicGlade` evidence and returns `null` for private/non-public glade messages; counters remain same-chat and require `10` public glade messages from each character.
- Evidence: `npm run lint`, `npm run typecheck`, `npm test` all PASS.
- Report: `.tasks/TASK-FT008-001/TASK-FT008-001-S-RED-VERIFY-R2-final-report-code-01.md`.

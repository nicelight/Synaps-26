---
description: Verification evidence for TASK-FT005-001 Glade Visibility And Participants.
status: active
---
# TASK-FT005-001 Verification

## Status
- PASS.
- SEMANTIC_VERDICT: pass.

## Gates
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Acceptance Evidence
- `50 m` visibility around active participant glades: `tests/unit/glade-chat-domain.test.mjs`, `tests/integration/glade-chat-access-query.test.mjs`.
- User in any participant glade can read: `query glade access allows a viewer in any participant glade`.
- Participant retained access after leaving: `retains participant read access after leaving glade without current exact location`, `query glade access keeps retained participant access after leaving`.
- Leader/guard assignment: `assigns leader to initiator, first five followers to guards and later followers to members`.
- Exact evidence policy: `does not accept display location evidence for exact glade eligibility`, `requires clean exact-action evidence for nonparticipant glade eligibility`, `query glade access denies display-location-only viewer evidence`.

## Out Of Scope Confirmed
- No messaging/lifecycle/persistence endpoint/UI/admin search implementation.

## Red Verification
- `TASK-FT005-001-S-RED-VERIFY-final-report-code-01.md`: PASS; no disciplined-but-wrong implementation found across location evidence, retained access, roles, visibility, scope creep or privacy checks.

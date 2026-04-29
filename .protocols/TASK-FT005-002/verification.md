# TASK-FT005-002 Verification

## Commands
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`

## Evidence
- Unit coverage: `tests/unit/glade-chat-domain.test.mjs` covers message limit, media TTL, first sender join, lifecycle timers, close prompt response and pin limit.
- Integration coverage: `tests/integration/glade-chat-access-query.test.mjs` covers send-message first join/activation and `operation_id` replay/mismatch.
- Event contract coverage: `tests/integration/contracts/events/glade-chat-events-contract.test.mjs` covers `glade_chat.*` allowed fields, forbidden field rejection, media TTL metadata, topic authorization and safe lifecycle/pin drafts.

## Verdict
- PASS.

## Red Verification
- SEMANTIC_VERDICT: semantic-fail
- Report: `.tasks/TASK-FT005-002/TASK-FT005-002-S-RED-VERIFY-final-report-code-01.md`
- Reason: `glade_chat` case-granted topic authorization is too broad because it approves staff/case delivery on normal `glade:{chat_id}` topics without case/grant topic scope, role, grant id or expiry required by the security/platform contract.

## Red Verification Fix
- Resolution: normal `glade:{chat_id}` authorization now allows only participants and normal glade visibility. Staff/case delivery requires a separate `admin:case:{case_id}:grant:{grant_id}:role:{role}:scope:{scope}:expires:{epoch_ms}` topic and active bounded `grantedGladeChatIds` scope.
- Evidence: `tests/integration/contracts/events/glade-chat-events-contract.test.mjs` rejects case grants on normal glade topics and validates the case-scoped topic contract.
- Gates after fix: PASS `npm run lint`; PASS `npm run typecheck`; PASS `npm test`.

## Red Verification R2
- SEMANTIC_VERDICT: pass
- Report: `.tasks/TASK-FT005-002/TASK-FT005-002-S-RED-VERIFY-R2-final-report-code-01.md`
- Evidence: normal `glade:{chat_id}` excludes staff grant authorization; separate case-scoped admin topic requires matching case, grant, role, scope, expiry and bounded chat scope; no new payload, lifecycle or idempotency semantic/security issue found.
- Gates: PASS `npm run lint`; PASS `npm run typecheck`; PASS `npm test`.

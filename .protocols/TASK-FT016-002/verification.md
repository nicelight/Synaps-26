---
description: Verification evidence for TASK-FT016-002.
status: active
---
# TASK-FT016-002 Verification

## Result
- VERDICT: PASS
- RED-FIX: semantic-fail resolved

## Evidence
- PASS: `npm run build && node --test tests/realtime/sse.test.mjs`
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`

## DB Verification
- SKIPPED: no DB migration, schema, seed or DB verifier changes were made.

## Red Verification
- SEMANTIC_VERDICT: semantic-pass
- R2 Report: `.tasks/TASK-FT016-002/TASK-FT016-002-S-RED-VERIFY-R2-final-report-code-01.md`
- R2 Evidence: PASS `npm run build && node --test "tests/realtime/sse.test.mjs" "tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs"`.
- R2 Result: viewport `subscription_id` is server-issued, client-supplied ids are ignored, active records are bound to authenticated `sessionId` and `characterId`, replacement revokes the prior topic, and delivery/replay authorization requires owner match.
- R2 Regression tests: cross-session `subscription_id` hijack denial and old-topic replay denial after replacement are covered in `tests/realtime/sse.test.mjs`.
- R1 Report: `.tasks/TASK-FT016-002/TASK-FT016-002-S-RED-VERIFY-final-report-code-01.md`
- R1 Blocking finding: client-supplied viewport `subscription_id` could be claimed by another authenticated character/session, making `map:viewport:{subscription_id}` authorization forgeable and allowing unauthorized map event delivery/replay for that topic.

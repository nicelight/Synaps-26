---
description: Red-fix implementation report for TASK-FT016-002 semantic-fail.
status: final
---
# TASK-FT016-002 Red-Fix Code Report

## Summary
- Fixed the semantic-fail from red verification: viewport `subscription_id` is server-issued and no longer accepted as a client-selected authorization capability.
- Bound each active viewport subscription to both authenticated `sessionId` and `characterId`, with a reverse index from `subscription_id` to its owner record.
- Replacement deletes the prior reverse-index entry, so old `map:viewport:{subscription_id}` topics are not authorized for delivery or cursor replay.

## Regression Coverage
- `SSE denies cross-session viewport subscription_id hijack`: another authenticated session/character cannot claim or receive a victim viewport topic even if it submits the victim id in the request body.
- `SSE authorizer delivers only active map viewport topics and denies historical replay after replacement`: cursor replay after replacement denies old-topic events and only delivers the current owner-bound topic.

## Verification
- PASS: `npm run build && node --test tests/realtime/sse.test.mjs`
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`

## Semantic Verdict
- semantic-fail resolved for the reported issue.

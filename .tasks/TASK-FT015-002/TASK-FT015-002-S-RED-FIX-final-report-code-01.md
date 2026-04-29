# TASK-FT015-002 Red-Fix Report

SEMANTIC_FIX_VERDICT: resolved

## Scope
- Owning slice: `telegram-notifications`.
- Owning contour: Telegram Webhook.
- Touched layers: slice `presentation` DTO validation and integration tests.
- No outbound Telegram Bot API delivery, cross-slice product decision or shared abstraction was added.

## Changes
- Tightened `parseTelegramWebhookUpdate` so accepted payloads must be normal plain objects with `Object.prototype` and an own `update_id` property.
- Preserved numeric validation: `update_id` must be a safe integer `>= 0`.
- Rejected inherited/prototype `update_id`, arrays, `null`, `Date` and custom-prototype payloads with the existing public-safe `TELEGRAM_WEBHOOK_INVALID` envelope.
- Kept secret validation before payload parsing and kept duplicate/old `update_id` ACK-without-dispatch semantics unchanged.

## Regression Coverage
- Added integration coverage for `Object.create({ update_id })` inherited-property bypass.
- Added integration coverage for arrays, `null`, `Date` and custom-prototype payloads.
- Asserted invalid object-shape payloads do not dispatch and do not leak sensitive payload values in the response.

## Verification
- PASS: `npm run lint`.
- PASS: `npm run typecheck`.
- PASS: `npm test` (`155` integration tests in the main integration layer; Telegram webhook subtests `142-151` passed; full suite passed).

## Result
- The semantic-fail from red verification is resolved for the identified parser bypass.

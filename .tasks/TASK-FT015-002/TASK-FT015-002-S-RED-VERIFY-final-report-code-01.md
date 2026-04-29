# TASK-FT015-002 Red Verification Report

SEMANTIC_VERDICT: semantic-fail

## Scope Checked
- Owning slice: `telegram-notifications`.
- Owning contour: Telegram Webhook.
- Touched layers: slice `presentation` with in-slice dedup/dispatch boundary.
- Runtime code was not modified during this pass.

## Findings
- FAIL: `parseTelegramWebhookUpdate` does not enforce a safe plain-object/own-field DTO shape. `isPlainObject` only checks `typeof value === "object"`, non-null and non-array, while `body.update_id` accepts inherited properties. A crafted object such as `Object.create({ update_id: 321 })` is accepted and dispatched, violating the requirement that accepted updates be safe plain objects with a required numeric `update_id` field.
- PASS: missing, nonnumeric, negative and unsafe numeric `update_id` values are rejected with `TELEGRAM_WEBHOOK_INVALID`, empty `details` and no raw payload/secret in the response.
- PASS: duplicate and older `update_id` values ACK with status `200` and do not invoke the injected dispatcher again.
- PASS: valid own numeric safe-integer `update_id >= 0` dispatches exactly once with the tested deduplicator.
- PASS: secret validation happens before payload parsing, missing runtime secret fails closed, and invalid secret responses are generic.
- PASS: no logging, `fetch`, Telegram API client, `sendMessage` or outbound Bot API side effect was found in `backend/src/slices/telegram-notifications`.

## Evidence
- `backend/src/slices/telegram-notifications/presentation/webhook.ts:51-58`: secret validation precedes body parsing.
- `backend/src/slices/telegram-notifications/presentation/webhook.ts:77-87`: parser checks numeric safe-integer `update_id >= 0`, but reads `body.update_id` without own-property validation.
- `backend/src/slices/telegram-notifications/presentation/webhook.ts:153-155`: `isPlainObject` does not reject custom-prototype objects.
- `tests/integration/telegram-webhook.test.mjs:99-135`: missing and nonnumeric update ids are covered with public-safe envelopes.
- `tests/integration/telegram-webhook.test.mjs:137-183`: duplicate and old updates are ACKed without duplicate dispatch.
- Targeted runtime check after `npm run build`: an object created via `Object.create({ update_id: 321 })` returned `200` and dispatched `[321]`.

## Top Substance Risks
- The webhook boundary can treat a non-DTO-shaped object as an accepted Telegram update. This is not a likely JSON-over-HTTP happy-path issue, but it is a boundary-hardening failure for an untrusted webhook parser and leaves future adapters/dispatchers exposed to inherited-property surprises.
- Tests provide false confidence because they cover missing/nonnumeric values but not own-property/custom-prototype payloads or `__proto__`/prototype-shaped objects.

## Hidden Assumptions
- The HTTP adapter will always pass a normal `JSON.parse` object with default prototype and own fields.
- Future dispatchers will not merge or trust the raw `payload` object in ways that amplify prototype-shaped input.

## Cross-Boundary Impact
- No cross-slice product decision or outbound notification matrix behavior was introduced.
- The issue is localized to the Telegram webhook presentation/application boundary and should be fixed there without `shared` extraction.

## Architectural Concerns
- The implementation remains in the correct slice and contour.
- The DTO validation is too permissive for the contract phrase "plain object" and should be tightened before downstream dispatch adapters are connected.

## State/Data Consistency Concerns
- The current in-memory high-watermark dedup is sufficient for this foundation task's local tests but is not durable across process restart. This is a residual production-readiness concern, not the immediate semantic-fail, because the current task scoped a foundation boundary and no outbound side effect exists by default.

## Operational Concerns
- Secret and payload leakage were not found in current handler responses or slice source logging.
- If an outer HTTP adapter logs full requests, that remains outside the reviewed code path and still needs adapter-level assurance before production deployment.

## Future Maintenance Cost
- Low-cost fix: require `Object.getPrototypeOf(body) === Object.prototype` or `null`, require `Object.hasOwn(body, "update_id")`, and add regression tests for inherited `update_id`, custom prototype and `__proto__`-shaped payloads.

## How This Could Still Be Wrong
- If the production adapter always deep-clones JSON into null-prototype-safe DTOs before this handler, the inherited-property exploit may be unreachable in production. That adapter guarantee is not present in the code or task evidence, so the boundary itself should remain defensive.

## Counterproposal / Escalation Path
- Do not close TASK-FT015-002 as semantically verified yet.
- Add a follow-up fix in `telegram-notifications/presentation/webhook.ts` to enforce own `update_id` on a safe plain object and add integration tests for prototype-shaped payload rejection.

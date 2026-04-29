---
description: FT-015 Telegram bot notification foundation and webhook.
status: draft
epic: EP-005
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# FT-015 Telegram Notifications

## Use Cases
- Telegram webhook receives bot updates through a protected endpoint.
- System sends critical notification categories outside Mini App.

## Acceptance Criteria
- MVP notification categories are limited to `service_moderation` and `critical_social`.
- `family` and `friendship` are not standalone broad categories in MVP; only the explicit `critical_social` triggers in the notification matrix are approved.
- Every notification implementation MUST follow the MVP matrix below for trigger, recipient, payload, rate limit and opt-out behavior.
- Telegram webhook requires Telegram secret validation.
- Accepted Telegram webhook updates MUST be plain objects with an own required numeric safe-integer `update_id >= 0`; inherited/prototype `update_id`, arrays, null, dates and custom-prototype payloads are rejected with the common public-safe error envelope and no raw payload details.
- Telegram webhook handling MUST deduplicate by Telegram `update_id` before dispatch: duplicate or older already processed `update_id` values are acknowledged idempotently and MUST NOT dispatch again.

## MVP Notification Matrix
| ID | Category | Trigger | Recipient | Payload | Rate limit | Opt-out |
|---|---|---|---|---|---|---|
| `moderation.report_status_changed` | `service_moderation` | A report submitted by the user receives a terminal status or requires user action. | Reporter character/account only. | `notification_id`, category, trigger id, public status label, safe reason code, created_at, Mini App deep link to the report/status screen. No chat body, exact location, Telegram raw data or staff notes. | Immediate; max `5` per recipient per `10 minutes`; coalesce repeated status updates for the same report into the latest state. | Not optional while reports are active; users may disable non-critical copies later only if an in-app report status remains available. |
| `moderation.character_restricted` | `service_moderation` | The recipient's character/account receives a moderation restriction, block, unblock or restoration that changes product access. | Affected user only. | `notification_id`, category, action type, public-safe reason code, effective_at, optional expires_at, appeal/help deep link. No reporter identity, evidence payload, chat body or exact location. | Immediate; max `3` per recipient per `10 minutes`; latest restriction state wins. | Not opt-out because it changes account/product access. |
| `critical_social.friendship_action_required` | `critical_social` | An involved friendship step requires near-term action from the recipient, such as handshake confirmation request or accepted friendship confirmation. | Involved character only. | `notification_id`, category, friendship id, public nickname of other character, action label, expires_at if applicable, Mini App deep link. No distance proof inputs, exact coordinates or chat excerpts. | Max `3` per sender-recipient pair per `30 minutes`; max `10` critical-social notifications per recipient per day; coalesce duplicate pending handshake reminders. | Opt-out allowed for `critical_social`; default on. Opt-out MUST NOT suppress in-app state. |
| `critical_social.family_action_required` | `critical_social` | An involved family action requires near-term action from the recipient: membership invite/acceptance, elder vote request or family decision result that directly affects membership/governance. | Active/invited family member or affected character only. | `notification_id`, category, family id, public family tag/name, action label, expires_at if applicable, Mini App deep link. No private member account data, unrelated vote details or location. | Max `3` per family-recipient pair per `30 minutes`; max `10` critical-social notifications per recipient per day; coalesce duplicate vote/invite reminders. | Opt-out allowed for `critical_social`; default on. Opt-out MUST NOT suppress in-app state. |

## Privacy And Delivery Rules
- Telegram notifications are derived from approved domain events or application commands; they do not decide domain outcomes.
- Notification payloads MUST be safe for Telegram transport and logs: no raw Telegram `initData`, bot token, session secret, exact `verified_location`, chat message body, media URL after expiry, staff notes or unrelated participant data.
- Deep links MUST be opaque Mini App routes or identifiers that require normal session authorization after open.
- If recipient has no deliverable Telegram chat id or bot delivery fails, the system records delivery failure/retry metadata only; product state remains available in-app.
- Critical-social opt-out is per recipient and category; service/moderation notifications that affect access, reports or safety are mandatory for MVP.

## Edge Cases & Failure Modes
- Invalid Telegram secret: reject webhook.
- Missing, inherited/prototype, nonnumeric or negative Telegram `update_id`: reject webhook with `TELEGRAM_WEBHOOK_INVALID`, empty public-safe details and no raw payload/secret leakage.
- Duplicate or older already processed Telegram `update_id`: return safe ACK without duplicate dispatch.
- Notification category not specified in the matrix: do not send a Telegram notification during implementation.
- Recipient opted out of `critical_social`: skip outbound Telegram delivery and keep the in-app state unchanged.
- Rate limit exceeded: coalesce to latest safe state where possible; otherwise skip delivery and keep audit/delivery metadata without sensitive payload.

## Verification Targets
- Endpoint map: `/telegram/webhook`.
- Notification matrix review: trigger, recipient, payload, rate limit and opt-out behavior are defined for every approved category.

## Test Strategy Pointers
- Contract tests for webhook auth and response envelope.
- Matrix contract tests MUST reject categories/triggers outside `service_moderation` and `critical_social` approved rows.
- Payload tests MUST assert forbidden sensitive fields are absent.
- Rate-limit and opt-out tests MUST cover mandatory service/moderation and optional critical-social behavior.

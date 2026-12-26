---
description: Normative security and platform contract for Telegram auth, location privacy, RBAC, moderation access, retention, idempotency, outbox/SSE and error payloads.
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - doc/EndpointMap.md
  - doc/ARCHITECTURE.md
---
# Security And Platform Contract

## Telegram Auth / Session
- Status: implementation security default; `TASK-W0-010` establishes HTTP-only cookie session as the working default now, with target Telegram WebView round-trip evidence retained as deployment readiness evidence.
- `TelegramAuthRequest` MUST validate Telegram Mini App `initData` signature/hash against the bot token secret.
- `auth_date` MUST have a bounded TTL; stale auth data is rejected with generic `TELEGRAM_AUTH_INVALID`.
- Raw `initData` MUST NOT be logged, persisted in audit/outbox, or returned in errors.
- Session issuance MUST bind to Telegram user id and Account id.
- Replay with stale or mismatched auth data MUST fail.
- Bot token and webhook secrets MUST come from protected runtime configuration, never hard-coded.
- Session token transport for MVP MUST follow [ADR-004](../adrs/ADR-004-telegram-webview-session.md): use an HTTP-only `Secure` cookie with Telegram WebView-compatible `SameSite` settings where supported by target deployment; if platform testing proves this impossible, implementation MUST stop for a replacement ADR before using bearer token storage.
- State-changing HTTP requests authenticated by the session cookie MUST pass an `Origin` allowlist check, or a `Referer` origin fallback when `Origin` is absent. Allowed origins come from deployment configuration (`CSRF_ALLOWED_ORIGINS`, with current HTTP bootstrap also accepting configured public/CORS origins). Missing, `null`, malformed or unlisted origins are rejected with a public-safe error envelope before the cookie-auth mutation handler runs.
- Telegram webhook POST is not browser cookie-authenticated and remains outside the CSRF origin guard; it MUST continue to rely on the Telegram webhook secret validation path.
- Access session TTL: `24 hours` sliding, max absolute lifetime `30 days` unless revoked.
- Refresh/rotation: successful Telegram re-auth rotates session id; role changes and passwordless account security events revoke active admin/moderator sessions.
- Logout invalidates the current session server-side.
- Session tokens MUST NOT be stored in `localStorage` in MVP; JavaScript-readable cookie or `sessionStorage` bearer-token fallback is also not approved without a replacement ADR.

## Location Privacy / Minimization
- Status: MVP security policy; this contract narrows the PRD phrase `видимость точной геопозиции доступна в продукте` until a later product/privacy decision explicitly expands exposure.
- Normal map responses MUST expose only `display_location` and MUST NOT expose raw `verified_location` to normal users.
- `verified_location` is server-side decision input for exact actions; clients receive decisions/errors, not raw precise coordinates of other characters.
- A viewer may receive their own current location at device/API precision for self UI.
- Other-character `display_location` MUST be privacy-safed before leaving the backend: precision no finer than `50 m`, never better than the accepted report accuracy, and safe for map rendering without exposing exact coordinates.
- Premium visibility of invisible characters does not grant raw `verified_location`; it only allows an otherwise hidden redacted marker.
- Moderator/admin location views require RBAC and audit when they reveal invisible characters or more sensitive context; exact staff views require a case grant or break-glass record.
- SSE/outbox/audit payloads MUST NOT include exact coordinates unless the event type allowlist explicitly permits it.

## Moderation And Admin Access
- Status: updated by `TASK-ADMIN-CHAT-SEARCH-DECISION`; this contract allows audited admin search/read while keeping moderator access case-bound.
- Default policy: chat and whisper bodies are private to authorized participants; staff access is denied unless one of the approved operational scopes below applies.
- Approved operational scopes:
  - report case context: a moderator/admin can view bounded context for an open report where the reporter is a participant or the report target/message belongs to the conversation;
  - admin chat search/read: any admin can search and read retained `glade`, `whisper`, `district` and `congress` chat content through the approved `/admin/chat-search` surface when the request satisfies the reason, query, result-limit, context, redaction and audit constraints below;
  - break-glass: a super admin can access a bounded scope for imminent safety or platform-integrity risk, with mandatory post-review.
- Case-bound moderator access MUST define actor account id, actor role, reason code, case/report id, conversation type, target conversation ids, message time window, expiry and audit payload before any content retrieval.
- Direct moderator lookup of a whisper by arbitrary `whisper_id` is not allowed unless backed by a report/case grant or break-glass record.
- Direct moderator browsing of all glade, whisper, district or congress history is not allowed.
- Admin `/admin/chat-search` MAY search/read across all retained `glade`, `whisper`, `district` and `congress` text history, including whispers and congress, only after implementation tasks can enforce all of these constraints:
  - caller has admin permission; `legal_request` is available to all admins and does not require super-admin-only elevation;
  - request includes allowlisted `reason_code`: `safety_investigation`, `user_support`, `abuse_prevention`, `legal_request` or `system_debug`;
  - request includes required non-empty `q`; matching is case-insensitive;
  - result set is capped at max `20` matching messages per query;
  - every returned match includes bounded context of at most `10` messages before and `10` messages after the matched message in the same conversation;
  - result DTOs use redaction rules from this contract and never include raw exact coordinates, Telegram auth data, unrelated participant account data, internal moderation notes outside the allowed surface or expired media bodies/URLs;
  - search applies retention and active hold policy; expired or physically deleted content is not searchable;
  - every query and every content view writes audit metadata with actor, role, reason code, chat types searched, result count, context count, time window when supplied and trace id;
  - audit payloads MUST NOT contain raw query text, query hashes, raw message bodies, text excerpts, media content or returned context content.

## Chat Content Retention, Redaction And Holds
- Text retention defaults remain bounded by data class:
  - glade, district and congress text: `365 days` unless a moderation/legal hold extends preservation;
  - whisper text: `90 days` unless a moderation/legal hold extends preservation;
  - media messages and media bodies: `5 minutes`; search results may retain only safe metadata after media expiry.
- Retention expiry MUST physically delete or irreversibly anonymize content unless an active hold exists.
- User-visible deletion and staff-search eligibility are separate: hidden/deleted-for-user messages may remain searchable only during retention or active hold and only inside an approved operational scope.
- Search/context result redaction MUST include:
  - message ids, conversation ids, timestamps, author character id/nickname and text excerpt/body only when allowed by the grant;
  - no raw `verified_location`, no raw Telegram ids/init data, no session/account secrets, no internal moderation notes outside the case;
  - no expired media body/URL; at most media type, expired marker and timestamp;
  - participant metadata limited to character ids, public nicknames and role relevant to the case.
- Audit payloads MUST store scope metadata, result counts, filters and grant ids where applicable; audit payloads MUST NOT store raw message bodies, raw search queries, query hashes, text excerpts, media content or returned context content.

## Case Grants And Break-Glass
- A case grant is an explicit authorization record created by `moderation-and-safety` for a report or by `admin-geo-and-roles`/RBAC for a compliance/export case.
- Grant TTL defaults:
  - report context grant: max `24 hours` and not beyond report resolution plus `24 hours`;
  - compliance/export grant: max `7 days`;
  - break-glass grant: max `4 hours`.
- Grant scope MUST be the minimum required conversation ids, participant ids, message ids or time window. Empty scope does not mean wildcard.
- Break-glass requires `super_admin`, reason code, justification text, bounded target scope and audit event before access; a second super-admin review MUST be recorded within `24 hours`.
- Break-glass MUST NOT become a reusable search shortcut; repeated use for the same pattern requires a new approved spec or policy change.

## RBAC
- Status: implementation security refinement over PRD's basic admin/moderator roles.
- Default policy is deny-by-default.
- Minimum permission groups: normal user, moderator report reviewer, geo admin, role admin, super admin/break-glass.
- Role changes, exact-location staff views, chat search and break-glass actions MUST be audited.
- Moderators MUST NOT grant moderator/admin roles.

## Retention And Deletion
- Status: proposed MVP operational defaults where PRD does not define exact retention; text-history retention remains subject to product/legal confirmation.
| Data class | MVP retention | User-visible deletion | Notes |
|---|---:|---|---|
| `location_reports_recent` | `72 hours` | not user-visible | physical delete after retention |
| `location_anomaly_events` | `180 days` | not user-visible | security evidence only |
| media messages | `5 minutes` | remove from chat and server | no durable outbox body payload |
| glade/district/congress text | `365 days` | leader deletion hides from user UI; physical deletion after retention unless moderation hold | searchable only for authorized admin/case scopes |
| whisper text | `90 days` | participant UI deletion hides locally; physical deletion after retention unless moderation hold | case access only; no broad moderator browsing |
| reports and context grants | `365 days` after resolution | not user-deletable during active case | report context scope must be bounded |
| blocks | retained while block exists plus audit | unblock removes active block effect | audit remains |
| audit events | `730 days` | not user-visible | payload redaction required |
| operation logs | `30 days` | not user-visible | store request hash, not sensitive body |
| outbox events | `14 days` after published or terminal failed | not user-visible | payload allowlist only |

- User-visible deletion, moderation hold, legal/admin hold and physical deletion/anonymization MUST remain separate concepts.

## Idempotency
- `operation_id` uniqueness scope MUST include actor, operation type or endpoint, and `operation_id`.
- The idempotency record MUST include a request hash or equivalent payload fingerprint.
- Reuse with same payload returns original result or equivalent current state.
- Reuse with different payload fails with a stable mismatch error.
- Idempotency record and domain mutation MUST be committed in the same transaction.

## Outbox / SSE Payloads
- Event payloads MUST be allowlisted per event type before implementation.
- Global forbidden field names and field-name patterns MUST be checked recursively across nested objects and arrays before any outbox, SSE or notification payload is serialized.
- Outbox, audit and SSE payloads MUST NOT include Telegram raw auth data, secrets or unredacted sensitive data.
- Subscriber authorization and topic filtering rules MUST be defined before implementing FT-016.
- Event payloads for map and location MUST use precision/redaction rules from the location privacy section.
- Every event-emitting task MUST include an `EventPayloadSpec` with allowed fields, forbidden fields, recipient/topic authorization and contract tests; without it the task stays `planned` or `blocked`, not `ready`.
- `EventPayloadSpec` is the named contract record for an event-producing task. It MUST name `event_type`, owning slice, event group, allowed payload fields, forbidden fields, topic key, recipient authorization, producer source, outbox/SSE/notification exposure and required contract tests; the global forbidden set remains mandatory for all nested payload fields even when an event-specific object field is allowlisted.
- Internal `OutboxEvent` payload and user-visible `SseEventEnvelope.payload` are separate exposure levels. An internal event MAY carry only the allowlisted fields needed by authorized adapters; SSE and Telegram notification adapters MUST further reduce payloads to the recipient-specific allowlist.
- If a task emits a new event type or changes an existing payload, it MUST update this contract or a linked feature-specific contract before code execution.

## Global Event Forbidden Fields
- The following fields are forbidden in every outbox/SSE/notification payload unless a later approved contract creates a narrower audited exception: raw `verified_location`, exact coordinates of other users, raw `LocationPointDto` for another character, raw Telegram `initData`, Telegram auth hash, bot token, webhook secret, session secret, access token, refresh token, password-like secret, private chat body for nonparticipants, private chat body without an active case grant for staff, unrelated account/profile data, internal moderation notes outside the grant scope, raw media body/URL after expiry, location proof inputs, anti-cheat evidence details and unrelated participant metadata.
- Public/user-visible events MUST prefer ids, state labels, public nicknames, safe previews, revisions and opaque deep links over raw domain evidence.
- Audit payloads for event delivery MUST store metadata such as event id, event type, actor/recipient ids, topic key, authorization decision and result; they MUST NOT store forbidden payload fields.

## Initial EventPayloadSpec Groups
| Event group | Owning slice / capability | Initial event types | Allowed payload fields | Forbidden fields | Topic key | Recipient authorization |
|---|---|---|---|---|---|---|
| `account.*` | `account-and-character-onboarding` / platform auth | `account.authenticated` | `account_id`, `character_id` when created/linked, `session_id` as opaque id only, `authenticated_at`, `revision` | raw `initData`, Telegram hash/payload, bot token, session secret, IP fingerprint | `character:{character_id}:self` or internal-only | Own account/character only; no normal SSE broadcast unless needed for current-session self state. |
| `character.*` | `account-and-character-onboarding`, `status-selection`, `map-presence`, `moderation-and-safety`, `admin-geo-and-roles` | `character.created`, `character.profile_updated`, `character.settings_updated`, `character.status_updated`, `character.visibility_updated`, `character.location_updated`, `character.location_suspicious_reported`, `character.blocked`, `character.unblocked`, `character.enlightened_updated` | `character_id`, public nickname/avatar/status fields, safe settings delta, visibility label, self location decision summary, block/restriction status for affected users, `revision`, `occurred_at` | exact coordinates for others, raw `verified_location`, location anomaly evidence, raw account data, admin-only notes | `character:{character_id}:self`, `character:{character_id}:public`, `admin:case:{case_id}` | Self receives own private state; public character topics require visibility policy; admin/moderator delivery requires RBAC and case/break-glass grant for sensitive variants. |
| `map.*` | `map-presence` | `map.marker_updated` | `marker_id`, `character_id`, safe `display_location`, `display_precision_meters`, beam/status preview, visibility state, `revision`, `occurred_at` | raw `verified_location`, exact coordinates, report accuracy/source, invisible marker without authorization, private profile fields | `map:viewport:{subscription_id}` | Authenticated character with active viewport subscription; server intersects viewport, visibility, block graph and privacy policy before delivery. |
| `geo_zone.*`, `district.*`, `spot.*` | `geo-zones-and-spots`, `admin-geo-and-roles` | `geo_zone.created`, `geo_zone.updated`, `district.created`, `district.updated`, `spot.created`, `spot.updated`, `spot.disabled`, `district.presence_entered`, `district.presence_left` | geo object id, type, public name/tag/short code, active/disabled state, safe geometry summary for public map objects, district id, `revision`, `occurred_at` | admin actor private data, raw user location used for district presence, disabled hidden fields for normal users | `geo:public`, `district:{district_id}`, `admin:geo` | Public active geo events to authorized map/admin views; admin-only mutation details require geo admin/moderator RBAC. |
| `glade_chat.*` | `glade-chat` | `glade_chat.created`, `glade_chat.activated`, `glade_chat.message_sent`, `glade_chat.close_prompt_started`, `glade_chat.closed`, `glade_chat.pinned`, `glade_chat.privacy_changed`, `glade_chat.leader_transferred`, `glade_chat.participant_removed` | `chat_id`, participant character ids/public nicknames where authorized, message id, message type, preview/body only for authorized readers, media metadata within TTL, role/state changes, safe map marker summary, `revision`, `occurred_at` | unrelated chat history, participant account data, expired media body/URL, exact participant coordinates, private chat body for nonparticipants | `glade:{chat_id}`, `map:viewport:{subscription_id}`, `admin:case:{case_id}:grant:{grant_id}:role:{role}:scope:{scope}:expires:{epoch_ms}` | Active/retained participants and users who pass glade visibility rules for public previews; private glade content only to participants; staff delivery MUST use the case/grant-scoped admin topic and an active bounded grant, never the normal `glade:{chat_id}` topic. |
| `whisper.*` | `whisper-chat` | `whisper.created`, `whisper.message_sent`, `whisper.ended` | `whisper_id`, participant character ids/public nicknames, message id/type/body for participants, media metadata within TTL, state, `revision`, `occurred_at` | any broadcast payload, content to nonparticipants, unrelated whisper ids, expired media body/URL, exact coordinates | `whisper:{whisper_id}`, `admin:case:{case_id}` | Participants only by default; moderator/admin only through active case grant or break-glass scope. |
| `district_chat.*` | `district-chat` | `district_chat.message_sent` | `district_id`, `chat_id`, message id/type/body for authorized district chat readers, author public character fields, `revision`, `occurred_at` | raw location proving district write access, exact coordinates, unrelated district history | `district:{district_id}` | Authenticated characters authorized to read that district chat; staff only through approved case/compliance scope. |
| `friendship.*` | `friendship` | `friendship.progress_updated`, `friendship.requested`, `friendship.established`, `friendship.removed` | `friendship_id` or request id, involved character ids/public nicknames, state, action_required flag, safe progress label/counts where product-approved, `revision`, `occurred_at` | raw message history, exact distance, verified-location proof inputs, unrelated friends list | `character:{character_id}:self`, `friendship:{friendship_id}` | Involved characters only; admin delivery only for approved operational scope. |
| `family.*` | `family-foundation`, `family-governance` | `family.created`, `family.invite_created`, `family.invite_rejected`, `family.invite_expired`, `family.member_joined`, `family.leave_requested`, `family.member_left`, `family.vote_created`, `family.vote_cast`, `family.vote_approved`, `family.vote_rejected` | `family_id`, public family name/tag/color, member character ids/public nicknames where authorized, invite/vote ids, decision state, action_required flag, `revision`, `occurred_at` | unrelated member private data, founder exact-location proof, private account data, hidden admin notes | `family:{family_id}`, `character:{character_id}:self` | Active family members for family topics; invited/affected character for self topics; admin views require RBAC/case scope. |
| `congress.*` | `congress-chat` | `congress.message_sent` | `family_id`, `chat_id`, message id/type/body for authorized elders, author public character fields, `revision`, `occurred_at` | messages to nonmembers/non-elders, unrelated family data, expired media body/URL | `family:{family_id}:congress`, `admin:case:{case_id}` | Active family elders only; staff only via case/compliance/break-glass grant. |
| `report.*` | `moderation-and-safety` | `report.created`, `report.status_updated` | `report_id`, reporter/target character ids only where authorized, status, safe reason/category, case/grant id metadata, `revision`, `occurred_at` | private chat content without grant, reporter identity to target unless explicitly approved, internal notes outside grant, exact coordinates | `report:{report_id}`, `character:{character_id}:self`, `admin:case:{case_id}` | Reporter receives own report status; moderators/admins require report-review/compliance scope; target receives only approved restriction/access-change events. |
| `account.roles_updated` | `admin-geo-and-roles` | `account.roles_updated` | `account_id`, affected character id when relevant, public role labels or permission group labels, effective_at, `revision`, `occurred_at` | actor secrets, raw session ids, unrelated roles/users, admin notes | `admin:account:{account_id}`, `character:{character_id}:self` | Affected account and authorized role admins; audit required. |
| `mini_game.*` | `local-minigame-foundation` | `mini_game.room_created`, `mini_game.participant_joined`, `mini_game.participant_left`, `mini_game.started`, `mini_game.cancelled`, `mini_game.completed` | room/session ids, definition id/name, participant public character ids/nicknames, state, safe trust warning category, `revision`, `occurred_at` | exact location eligibility proof, detailed cheat/anomaly history, rewards/datasets/gameplay result fields outside MVP | `mini_game:room:{room_id}`, `mini_game:session:{session_id}` | Room/session participants; admin access only for operational scope. |

## Topic Authorization
- SSE subscription requires an authenticated character session. Internal outbox consumers also require an approved platform adapter identity.
- Topic authorization is deny-by-default. A subscriber receives only topics for own character/account, currently visible map viewport, chats where authorized, family/congress membership, involved friendship/family actions, report ownership, mini-game participation, or moderator/admin case grant.
- `/realtime/map-viewport` MUST constrain map topics to the current viewport and visibility policy. Updating the viewport replaces the effective map topic scope; it does not grant historical replay outside the new scope.
- Authorization MUST be checked at delivery time, not only at subscription time, because visibility, block graph, family membership, grants and roles can change.
- Expired cursor requires resync via query endpoints; server must not replay unauthorized historical events.
- Topic keys MUST be opaque enough for transport and logs: ids are allowed, but topic names MUST NOT embed raw coordinates, Telegram ids, secrets, private message text or search queries.
- Moderator/admin topics MUST include a case/grant/break-glass scope id and expiry. Empty grant scope never means wildcard.
- Normal chat topics such as `glade:{chat_id}` MUST NOT authorize staff case-grant delivery. Staff delivery for glade content requires a distinct admin/case topic containing `case_id`, `grant_id`, `role`, `scope` and expiry evidence, plus delivery-time validation against the bounded conversation scope.

## Initial Per-Event Constraints
- `account.authenticated`: Account id/session metadata only; no raw `initData`, hash, bot token or Telegram payload.
- `character.created`, `character.profile_updated`, `character.status_updated`, `character.settings_updated`: character id and public/profile/settings deltas allowed; no exact location.
- `character.location_updated`: self event may include own location decision; map events for others use display marker payload only.
- `character.location_suspicious_reported`: self/admin security event only; no public broadcast.
- `map.marker_updated`: marker id, safe display position, beam color, status preview and revision only.
- `glade_chat.message_sent`, `district_chat.message_sent`, `congress.message_sent`: message DTO only to authorized subscribers; media URL expires according to media TTL.
- `whisper.message_sent`: participants only, or moderator case grant; never viewport broadcast.
- `friendship.*`: involved characters only; do not include raw distance calculation inputs.
- `family.*`: family members/admin authorized views only; do not include unrelated private account data.
- `report.*`: reporter and authorized moderator/admin case views only; no chat bodies unless case grant permits.
- `mini_game.*`: room/session participants only, plus safe trust warning category.

## EventPayloadSpec Checklist
- Before an event-producing task can move to `ready` or execute, its plan MUST name an existing `EventPayloadSpec` row or add a new approved row.
- Contract tests MUST cover allowed field serialization, forbidden field rejection/redaction, authorized recipient delivery, unauthorized recipient denial and cursor replay authorization for SSE-exposed events.
- Location-related tests MUST assert that public events do not contain `verified_location`, exact coordinates or raw report inputs.
- Chat-related tests MUST assert that nonparticipants and staff without a grant cannot receive private content.
- Auth/platform tests MUST assert that raw `initData`, secrets and session tokens never appear in outbox, SSE, notification, audit delivery payloads or error details.
- If a change cannot satisfy this checklist, record the missing requirement in the relevant specification before implementation.

## Telegram Notification Contract
- Status: approved MVP matrix for `TASK-W0-007`; this contract closes the previous open exact-notification-list gap for MVP implementation.
- Telegram notification delivery belongs to the `telegram-notifications` slice. Product slices own domain decisions and may only expose approved events/application commands for notification adaptation.
- Approved MVP categories are only:
  - `service_moderation`: report/status and account/character access-change notifications that are needed for safety or service operation;
  - `critical_social`: friendship/family actions requiring near-term user attention and already visible in-app.
- Standalone broad `family`, `friendship`, marketing, engagement, proximity, chat-message and map-presence notification categories are not approved for MVP.
- Unknown trigger/category combinations MUST NOT produce Telegram delivery.
- Incoming Telegram webhook updates are untrusted dispatch inputs until secret validation and DTO validation pass. Accepted webhook DTOs MUST be plain objects with an own required numeric safe-integer `update_id >= 0`; missing, inherited/prototype, nonnumeric, non-plain or otherwise invalid `update_id` values are rejected with `TELEGRAM_WEBHOOK_INVALID`, empty error details and no raw payload or secret leakage.
- Telegram webhook update deduplication MUST happen before dispatch. Duplicate or older already processed `update_id` values are acknowledged idempotently and MUST NOT invoke outbound dispatch again.

| Trigger | Category | Recipient | Allowed payload | Rate limit | Opt-out behavior |
|---|---|---|---|---|---|
| `moderation.report_status_changed` | `service_moderation` | Reporter only. | notification id, category, report/status id, public status label, safe reason code, created_at, Mini App deep link. | Immediate; max `5` per recipient per `10 minutes`; coalesce same-report updates to latest state. | Mandatory while report lifecycle is active; do not suppress access-critical service copies. |
| `moderation.character_restricted` | `service_moderation` | Affected user only. | notification id, category, action type, safe reason code, effective_at, optional expires_at, appeal/help deep link. | Immediate; max `3` per recipient per `10 minutes`; latest restriction state wins. | Mandatory because it changes account/product access. |
| `critical_social.friendship_action_required` | `critical_social` | Involved character only. | notification id, category, friendship id, other character public nickname, action label, optional expires_at, Mini App deep link. | Max `3` per sender-recipient pair per `30 minutes`; max `10` critical-social notifications per recipient per day; coalesce duplicate pending handshake reminders. | Recipient may opt out of `critical_social`; in-app state remains authoritative. |
| `critical_social.family_action_required` | `critical_social` | Invited/active/affected family member only. | notification id, category, family id, public family tag/name, action label, optional expires_at, Mini App deep link. | Max `3` per family-recipient pair per `30 minutes`; max `10` critical-social notifications per recipient per day; coalesce duplicate vote/invite reminders. | Recipient may opt out of `critical_social`; in-app state remains authoritative. |

- Notification payloads MUST NOT include raw Telegram ids beyond delivery addressing, raw `initData`, bot token, session secrets, exact `verified_location`, distance proof inputs, chat bodies, media bodies/URLs after expiry, staff notes, reporter identity for restriction notices, unrelated participant account data or internal moderation evidence.
- Deep links MUST be opaque and require normal app authorization after opening; Telegram message text must be public-safe if screenshotted or forwarded.
- Delivery failures, retries and rate-limit drops may be logged only as metadata: trigger id, category, recipient character/account id, delivery status, retry count and timestamps. They MUST NOT store forbidden payload fields.
- Critical-social opt-out is per recipient and category, default on. Opt-out cannot hide in-app state or domain-required actions.
- Service/moderation opt-out is not supported in MVP for access, safety or active report lifecycle notifications.

## Error Envelope Anti-Leak Rules
- Error `message` MUST be public-safe.
- Error `details` MUST be allowlisted per error code.
- Error details MUST NOT expose secrets, raw auth payloads, exact coordinates, private chat ids, moderation context, or internal validation internals unless explicitly authorized.
- Auth failures should be generic and traceable only via server-side `trace_id`.

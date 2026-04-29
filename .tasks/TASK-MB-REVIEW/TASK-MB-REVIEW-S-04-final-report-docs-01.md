# TASK-MB-REVIEW S-04 Security/Privacy Review

## Scope

Fresh-context review of security/privacy risks implied by Memory Bank after PRD bootstrap.

Focus areas: Telegram auth, secrets, exact location, moderator access to chats/whispers, retention, RBAC, idempotency, outbox and error envelope.

Reviewed sources:
- `.memory-bank/spec-index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/invariants.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/features/FT-006-whisper-chat.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/features/FT-015-telegram-notifications.md`
- `.memory-bank/features/FT-016-realtime-sse.md`
- `doc/PRD.md`
- `doc/BRIEF.md`
- `doc/EndpointMap.md`

Note: `doc/ARCHITECTURE.md` is referenced as canonical architecture source by `AGENTS.md`, but is absent. `.memory-bank/spec-index.md` also states it is absent and falls back to PRD/BRIEF draft guidance.

## Positive Controls Already Present

- Exact-location payloads, Telegram `initData`, provider secrets and sensitive auth payloads are explicitly forbidden in application logs in `.memory-bank/invariants.md:23` and `.memory-bank/testing/index.md:39`.
- Backend authority for geo rules, visibility, chat access and precise actions is explicit in `.memory-bank/invariants.md:12`, `.memory-bank/product.md:43`, and `doc/PRD.md:992-998`.
- `display_location` and `verified_location` are separated in `.memory-bank/invariants.md:14`, `.memory-bank/requirements.md:22`, `.memory-bank/features/FT-002-map-presence.md:21-22`, and `doc/PRD.md:181-183`.
- Retention defaults exist for recent location reports and anomaly events in `doc/PRD.md:210-212`, `doc/EndpointMap.md:213-218`, and `.memory-bank/testing/index.md:41`.
- Important mutations require `operation_id`, and outbox events are expected in the same transaction in `.memory-bank/invariants.md:17-18`, `doc/EndpointMap.md:38-50`, and `doc/PRD.md:954-955`.
- Common error envelope and stable error codes are required in `.memory-bank/requirements.md:39`, `doc/EndpointMap.md:23-35`, and `doc/PRD.md:1035-1039`.

## Findings

### P0: Moderator/admin chat access is internally inconsistent and too broad for privacy launch

Evidence:
- `doc/PRD.md:1017` says moderators see all chats within operational rights.
- `doc/PRD.md:1031` narrows report access to relevant context: chats where the reporter already participates.
- `.memory-bank/features/FT-012-moderation-and-safety.md:21` says moderator sees conversations where reporter already participates.
- `.memory-bank/features/FT-006-whisper-chat.md:15` and `.memory-bank/features/FT-006-whisper-chat.md:27` allow moderator whisper inspection under operational access and audit, but do not define the access grant.
- `doc/EndpointMap.md:364` exposes whisper messages to `participant/moderator` by `whisper_id`, without tying access to a report, case, reason, scope, expiration, or second factor.
- `doc/EndpointMap.md:573` adds admin chat search, while `doc/PRD.md:999` requires text history search for admins.

Risk:
Normal users are promised whisper privacy, but current specs permit broad moderator lookup and admin search without a normative least-privilege model. Audit alone is not a sufficient access-control rule. This can lead to unauthorized staff access to private one-to-one chats and sensitive local context.

Required fix:
- Add a normative `moderation-access` contract/runbook before implementation.
- Define case-bound access: report id, actor role, reason code, target chat ids, allowed message window, expiry, audit payload, and denial rules.
- Remove or constrain direct moderator whisper lookup by arbitrary `whisper_id`; require report/case-scoped context grants unless an explicit break-glass flow is documented.
- Define admin search scope, retention, redaction and audit review rules.

### P0: Exact location privacy is acknowledged but minimization/visibility rules are insufficient

Evidence:
- `doc/PRD.md:177` states exact geolocation visibility is available in the product.
- `doc/PRD.md:181-182` and `.memory-bank/features/FT-002-map-presence.md:21-22` separate display and verified location, but do not define whether `display_location` is fuzzed, rounded, delayed, snapped, or otherwise privacy-preserving.
- `doc/EndpointMap.md:70-77` defines `LocationPointDto` with raw latitude/longitude and accuracy fields.
- `doc/PRD.md:661-670` stores raw display and verified lat/lon fields.
- `doc/PRD.md:194` gives premium users, moderators and admins visibility into invisible characters, but no minimization or abuse controls are specified.
- `.memory-bank/requirements.md:24` only says retention must follow MVP defaults and sensitive payloads must not be logged.

Risk:
The Memory Bank permits precise tracking of nearby users, including exact display coordinates and visibility exceptions, without specifying who can see exact coordinates, at what precision, for how long, or under what consent state. For a geo-social app this is a launch-blocking privacy and stalking risk.

Required fix:
- Add a location privacy contract defining precision classes for normal users, friends, moderators, admins and premium visibility.
- Specify whether `display_location` is raw or privacy-reduced; if reduced, define rounding/jitter/snap/delay rules and maximum precision.
- Define access policy for invisible characters and exact location admin views.
- Define redaction rules for API responses, SSE payloads, audit payloads and outbox payloads containing location.

### P1: Telegram auth is under-specified for secure implementation

Evidence:
- `.memory-bank/features/FT-001-account-and-character-onboarding.md:13` requires Telegram auth and session creation.
- `doc/EndpointMap.md:19` says user contour is authorized through Telegram init data/session.
- `doc/EndpointMap.md:128` defines `POST /auth/telegram` with `TelegramAuthRequest`, but exact DTO fields are open in `doc/EndpointMap.md:54` and `doc/EndpointMap.md:700`.
- `.memory-bank/invariants.md:23` forbids logging `initData`, but no validation, replay or session lifecycle rules are normative.

Risk:
Implementers can produce a formally compliant but insecure auth path: accepting unsigned/expired init data, missing Telegram hash verification, replayable auth payloads, weak session cookies/tokens, no binding to Telegram user id, or logging/retaining raw auth material.

Required fix:
- Add an auth contract for Telegram Mini App `initData` validation: signature/hash validation, auth_date TTL, replay handling, bot token secret handling, account binding, session TTL/rotation, cookie/token security properties and raw payload retention policy.
- Add negative tests for invalid signature, stale auth_date, replay, mismatched user, and no logging of raw `initData`.

### P1: Secrets handling is limited to logging bans, not lifecycle or storage

Evidence:
- `.memory-bank/invariants.md:23` and `.memory-bank/testing/index.md:39` ban logging provider secrets.
- `.memory-bank/features/FT-015-telegram-notifications.md:18-21` requires Telegram secret validation for webhook.
- `doc/EndpointMap.md:644` exposes `/telegram/webhook` with `Telegram secret` auth.

Risk:
The specs do not define secret source, storage, rotation, comparison method, transport assumptions, or operational handling. A webhook can be implemented with hard-coded secrets, unsafe string comparison, leaked config, or no rotation path while still satisfying current wording.

Required fix:
- Add a secrets contract/runbook covering environment/config source, no hard-coding, rotation procedure, least-privilege access, constant-time comparison for shared secret tokens where applicable, and no secret values in audit/error/outbox payloads.

### P1: Retention policy is incomplete for chat text, deleted chats, reports, audit and outbox payloads

Evidence:
- Location retention is specified: `location_reports_recent = 72 hours`, `location_anomaly_events = 180 days` in `doc/PRD.md:1024-1026` and `doc/EndpointMap.md:213-218`.
- Media retention is specified as 5 minutes in `.memory-bank/testing/index.md:42`, `doc/PRD.md:1000`, and `doc/PRD.md:1030`.
- Text messages are stored and indexed for admin search in `doc/PRD.md:1028` and `doc/PRD.md:999`.
- Deletion/retention for chat text after user-visible deletion is explicitly open in `doc/PRD.md:1029`, `doc/PRD.md:1257`, and `doc/EndpointMap.md:705`.
- Audit events contain arbitrary `payload_json` in `doc/PRD.md:919-927`.
- Outbox events contain arbitrary `payload_json` in `doc/PRD.md:929-937`.

Risk:
The current Memory Bank can lead to indefinite retention of sensitive chat text, whispers, report context, audit payloads and outbox payloads. This conflicts with the privacy tone and increases breach impact.

Required fix:
- Add a data retention matrix before implementation: location, chat text, whisper text, district/congress text, report descriptions/context, blocks, audit events, operation logs and outbox events.
- Define deletion semantics separately for user-visible deletion, moderation hold, legal/admin hold and physical deletion/anonymization.
- Define redaction for audit/outbox payloads and whether outbox payloads may include message bodies or exact coordinates.

### P1: RBAC is too coarse for admin/moderator risk surface

Evidence:
- `doc/EndpointMap.md:21` defines admin contour as the same `Account` with `is_admin` or `is_moderator`.
- `.memory-bank/features/FT-013-admin-geo-and-roles.md:13` allows admin to manage moderator roles, blocks and reports.
- `doc/EndpointMap.md:562` allows `PATCH /admin/accounts/{account_id}/roles` for admin.
- `.memory-bank/features/FT-013-admin-geo-and-roles.md:20` only states moderator cannot appoint moderators if admin-only.
- `.memory-bank/testing/index.md:28` asks for RBAC tests, but no role/permission matrix exists.

Risk:
Boolean roles are insufficient for least privilege across report review, chat search, exact location access, geo-zone management, role assignment, gender/enlightened changes and break-glass access. Privilege escalation and overbroad internal access are likely.

Required fix:
- Add RBAC matrix with permissions per endpoint and data field.
- Separate at least: normal user, moderator report reviewer, geo admin, role admin, super admin/break-glass.
- Define self-management restrictions, two-person or elevated checks for role changes, audit requirements and deny-by-default behavior.

### P1: Idempotency contract lacks replay safety details

Evidence:
- `doc/EndpointMap.md:38-50` requires `operation_id` for important mutations.
- `doc/PRD.md:911-917` defines `OperationLog` with operation id, actor ids, type and result ref.
- `doc/PRD.md:954` states important mutations use `operation_id` and `OperationLog`.

Risk:
The current `OperationLog` shape does not define uniqueness scope, request hash, response replay behavior, conflict behavior when the same `operation_id` is reused with a different payload, TTL, or transaction isolation. Attackers or buggy clients can accidentally or intentionally replay important actions across endpoints or actors.

Required fix:
- Add an idempotency contract: unique key scope `(actor_account_id/account_character_id, operation_type or endpoint, operation_id)`, request hash, original response/result replay, mismatch error code, expiry policy and same-transaction guarantees.

### P1: Outbox and SSE payload security is not constrained

Evidence:
- `.memory-bank/invariants.md:18` requires domain events through `OutboxEvent` in the same transaction.
- `doc/PRD.md:929-937` defines `OutboxEvent.payload_json` as arbitrary JSONB.
- `.memory-bank/features/FT-016-realtime-sse.md:30` includes event groups for chats, whispers, reports and map.
- `doc/EndpointMap.md:112-120` defines generic `SseEventEnvelope.payload: object`.
- `doc/EndpointMap.md:700-702` leaves exact DTO and SSE payload/topic filtering open.

Risk:
Outbox/SSE may accidentally carry raw exact location, auth material, chat bodies, report descriptions or admin-only data across broad event groups. Since outbox events are persisted and SSE is realtime, payload overexposure becomes durable and user-visible.

Required fix:
- Add event payload classification and allowlist for each event type.
- Require no raw Telegram auth data or secrets in outbox/audit/SSE.
- Define location precision/redaction per event and topic.
- Define subscriber authorization and topic filtering rules before implementing FT-016.

### P2: Error envelope lacks anti-leak rules for sensitive details

Evidence:
- Error envelope includes free-form `details` in `doc/EndpointMap.md:23-35` and `doc/PRD.md:1035-1039`.
- Stable errors are listed per feature, for example auth error `TELEGRAM_AUTH_INVALID` in `doc/EndpointMap.md:155-166` and SSE errors in `doc/EndpointMap.md:690-696`.

Risk:
Free-form `details` may leak exact coordinates, auth validation internals, role information, existence of private chats, or moderation context. Stable codes alone do not prevent information disclosure.

Required fix:
- Add error envelope security rules: public-safe messages, details allowlist, no secrets/auth payloads/exact coordinates/private chat ids unless authorized, generic auth failures, trace id correlation only server-side.

### P2: Missing canonical architecture document weakens security boundary review

Evidence:
- `AGENTS.md` requires `doc/ARCHITECTURE.md` as canonical architecture source.
- `.memory-bank/spec-index.md:44` notes `doc/ARCHITECTURE.md` is absent and uses PRD/BRIEF draft guidance.

Risk:
Security boundaries across slices, contours and shared infrastructure are not anchored in a canonical architecture document. This makes it harder to enforce auth/RBAC, event filtering, data retention and shared-boundary rules consistently.

Required fix:
- Add or restore `doc/ARCHITECTURE.md`, or promote equivalent Memory Bank architecture docs before execution.
- Explicitly map contours: Mini App user, Telegram webhook, admin web, moderator tools, realtime/SSE and internal outbox publisher.

## Blocking Fix List

Before autonomous implementation or task execution, add normative specs/contracts for:

1. Telegram auth/session validation and raw `initData` handling.
2. Location privacy/minimization and exact-location access policy.
3. Moderation/admin access model for chats, whispers, report context and chat search.
4. RBAC permission matrix and role-change controls.
5. Retention/deletion matrix for location, chat text, whispers, reports, audit, operation logs and outbox.
6. Idempotency semantics beyond presence of `operation_id`.
7. Outbox/SSE payload allowlists, redaction and topic authorization.
8. Error envelope anti-leak rules.
9. Canonical architecture/boundary doc or equivalent Memory Bank architecture layer.

## VERDICT: REJECT

Security/privacy posture is directionally correct but not implementable safely from the current Memory Bank. The blockers above are specification gaps, not code issues. They should be resolved in the spec layer before implementation tasks begin.

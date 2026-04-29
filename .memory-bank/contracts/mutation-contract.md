---
description: Endpoint-level mutation, operation_id, idempotency and OutboxEvent contract matrix.
status: draft
source_of_truth:
  - doc/EndpointMap.md
  - .memory-bank/contracts/security-and-platform.md
---
# Mutation Contract

## Global Rule
Important mutations require `operation_id`, idempotent handling and same-transaction domain state + outbox/audit writes where applicable.

## Idempotency Scope
- Unique key: `(actor_account_id or actor_character_id, operation_type, operation_id)`.
- Store request hash/fingerprint, result reference, created_at and terminal status.
- Request hash/fingerprint represents the stable client command intent/payload; it MUST NOT include mutable server-derived eligibility/read-model context such as friendship count or family membership.
- Same payload replay returns original result or equivalent current state.
- Different payload with same key returns stable idempotency mismatch error.

## Mutation Matrix
| Slice | Mutations requiring `operation_id` | Expected event/audit |
|---|---|---|
| onboarding | profile update, geo consent, initial onboarding completion commands | `character.profile_updated`, audit for admin-only changes |
| status-selection | set starting status during onboarding, update preset/custom status after onboarding | `character.status_updated` |
| map-presence | visibility update | `character.visibility_updated` |
| geo-zones-and-spots | geo-domain validation state changes, if any | geo-domain events only when owned state changes |
| glade-chat | create, send message, close prompt response, pin, transfer leader, remove participant, private, invite, approve invite, delete, media upload | `glade_chat.*`, message event, audit for moderation-sensitive actions |
| whisper-chat | create, send message, end | `whisper.*` |
| district-chat | send district message | `district_chat.message_sent` |
| friendship | create request, confirm, remove | `friendship.*` |
| family-foundation | create family, invite, accept invite, create/cancel leave request | `family.*` |
| family-governance | create vote, cast ballot | `family.vote_*` |
| congress-chat | send congress message | `congress.message_sent` |
| moderation-and-safety | create report, create/remove block, update report status | `report.*`, `character.blocked`, `character.unblocked`, audit |
| admin-geo-and-roles | admin create/update/disable city/district/spot, role update, admin gender update, set enlightened | `geo_zone.*`, `district.*`, `spot.*`, `account.roles_updated`, `character.*`, admin audit |
| local-minigame-foundation | create/join/start/leave room, cancel session | `mini_game.*` |

## High-Rate Exception
`/presence/location-reports` does not require client `operation_id`; it uses timestamps, rate limits, server deduplication and location anomaly tracking.

## Outbox Payload Rule
Outbox payloads follow [.memory-bank/contracts/security-and-platform.md](security-and-platform.md): event payload allowlists and sensitive-data exclusions.

## EventPayloadSpec Readiness Rule
- Every event-emitting mutation MUST name an approved `EventPayloadSpec` from [.memory-bank/contracts/security-and-platform.md](security-and-platform.md) before implementation starts.
- If the mutation needs a new event type, changed payload field or new recipient/topic rule, the spec update happens first and the implementation task remains `planned` or `blocked` until approved.
- The mutation handler MUST write only fields allowed by the named `EventPayloadSpec` into `OutboxEvent`; global forbidden field names and field-name patterns MUST be rejected recursively across nested objects and arrays before serialization; SSE and notification adapters may further reduce fields per recipient, but MUST NOT add fields that were absent from the producer spec.
- Same-transaction state + `OutboxEvent` writes are required for event-producing important mutations; high-rate telemetry exceptions still must not emit public events without an `EventPayloadSpec`.

## Initial EventPayloadSpec Mapping
| Slice | Expected event/audit | Required `EventPayloadSpec` |
|---|---|---|
| onboarding | `account.authenticated`, `character.created`, `character.profile_updated`, `character.settings_updated` | `account.*`, `character.*` |
| status-selection | `character.status_updated` | `character.*` |
| map-presence | `character.location_updated`, `character.location_suspicious_reported`, `character.visibility_updated`, `map.marker_updated` | `character.*`, `map.*` |
| geo-zones-and-spots | geo-domain events when owned state changes | `geo_zone.*`, `district.*`, `spot.*` |
| glade-chat | `glade_chat.*`, message event, audit for moderation-sensitive actions | `glade_chat.*` |
| whisper-chat | `whisper.*` | `whisper.*` |
| district-chat | `district_chat.message_sent`, `district.presence_entered`, `district.presence_left` | `district_chat.*`, `district.*` |
| friendship | `friendship.*` | `friendship.*` |
| family-foundation | `family.*` | `family.*` |
| family-governance | `family.vote_*` | `family.*` |
| congress-chat | `congress.message_sent` | `congress.*` |
| moderation-and-safety | `report.*`, `character.blocked`, `character.unblocked`, audit | `report.*`, `character.*` |
| admin-geo-and-roles | `geo_zone.*`, `district.*`, `spot.*`, `account.roles_updated`, `character.*`, admin audit | `geo_zone.*`, `district.*`, `spot.*`, `account.roles_updated`, `character.*` |
| local-minigame-foundation | `mini_game.*` | `mini_game.*` |
| telegram-notifications | outbound notification delivery events/adapters | source event spec plus Telegram notification contract |

## Test Requirements
- For every mutation endpoint: first call succeeds, same `operation_id` + same payload replays safely, same `operation_id` + different payload fails.
- For every event-emitting mutation: state change and `OutboxEvent` are in the same transaction.
- For every event-emitting mutation: contract tests assert the named `EventPayloadSpec`, forbidden field exclusion and topic/recipient authorization for any SSE or notification exposure.

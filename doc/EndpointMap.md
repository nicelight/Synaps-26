# Endpoint Map: Synaps MVP v0

Статус: черновой контрактный скелет для spec layer.

Implementation note: этот документ описывает целевой MVP API и остается шире текущего backend presentation runtime. Роуты, для которых в коде нет exported route metadata/handler, считаются `planned` или `foundation/contract-only`, а не доступным HTTP API. Текущие implemented route metadata проверяются lightweight contract test against this map.

Этот документ не заменяет detailed specs. Он фиксирует первичную карту API, DTO, событий и идемпотентности, чтобы следующие спецификации не расходились по границам slices.

## 1. Общие правила API

### Base URL

Все endpoints MVP используют префикс:

```text
/api/v1
```

### Auth

Основной пользовательский контур авторизуется через Telegram init data/session.

Админский контур использует тот же `Account`, но требует `is_admin` или `is_moderator`.

### Error envelope

Все ошибки возвращаются в едином формате:

```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": {}
  },
  "trace_id": "string"
}
```

### operation_id

`operation_id` обязателен для важных мутаций, где опасны дубли:

1. отправка сообщений;
2. создание, закрепление, приватизация или удаление беседы;
3. дружба;
4. создание семьи, приглашения, выход, голосования;
5. жалобы и блокировки;
6. админские изменения;
7. создание и вход в mini-game room.

`operation_id` не обязателен для high-rate telemetry endpoints, например location reports. Для них сервер использует rate-limit, timestamps и собственную дедупликацию.

### Success status codes

Endpoint tables declare DTO shape; implemented route metadata/handlers must also keep a stable success status policy:

```text
200 OK: successful queries, updates, idempotent mutation replays and commands that return current resource state without creating a new top-level resource
201 Created: commands that create a new top-level resource or operation record intended as a newly addressable resource
204 No Content: commands that intentionally return no response body, for example logout
```

When a command returns a `ChatMessageResponse` for a message id supplied by the client request, MVP handlers may use `200 OK`; idempotency is carried by the response `idempotency` block.

### DTO names

DTO в этом документе указываются по имени. Их точные поля должны быть раскрыты в detailed spec каждого slice.

## 2. Common DTO

### OperationRequestMeta

```text
operation_id: uuid
```

### RevisionedResponseMeta

```text
revision: bigint | null
```

### LocationPointDto

```text
lat: decimal
lon: decimal
accuracy_meters: decimal | null
client_reported_at: timestamp | null
```

### MapViewportDto

```text
bbox: { west, south, east, north }
zoom: number
limit: 30
```

### GeoGeometryDto

```text
shape_type: circle | polygon
center: LocationPointDto | null
radius_meters: decimal | null
polygon: GeoJSON Polygon | MultiPolygon | null
```

### ChatMessageDto

```text
id: uuid
chat_type: glade | whisper | district | congress
chat_id: uuid
author_character_id: uuid
message_type: text | media
body: string | null
media_url: string | null
media_expires_at: timestamp | null
preview_text: string
created_at: timestamp
revision: bigint
```

### ChatMessageResponse

```text
...ChatMessageDto fields
idempotency: { operation_id: uuid, replayed: boolean } | null
```

Chat send endpoints return the common message fields at the response top level. Slice-specific read history responses use `ChatMessagesResponse` with `messages: ChatMessageDto[]`.

### SseEventEnvelope

```text
event_id: uuid
event_type: string
topic_key: string
revision: bigint | null
payload: object
created_at: timestamp
```

`topic_key` is public realtime routing metadata for the authorized SSE delivery path. It must follow topic authorization rules and must not embed raw coordinates, Telegram ids, secrets, private message text or search queries.

## 3. account-and-character-onboarding

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/auth/telegram` | no session | no | `TelegramAuthRequest` | `AuthSessionResponse` |
| POST | `/auth/logout` | account | no | none | no body (`204`) |
| PATCH | `/characters/me/profile` | character | yes | `UpdateCharacterProfileRequest` | `CharacterProfileResponse` |
| POST | `/characters/me/geo-consent` | character | yes | `SetGeoConsentRequest` | `OnboardingStateResponse` |
| PATCH | `/characters/me/settings` | character | yes | `UpdateCharacterSettingsRequest` | `CharacterSettingsResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/me` | account | `CurrentAccountCharacterResponse` |
| GET | `/onboarding/state` | character | `OnboardingStateResponse` |
| GET | `/avatars/presets?gender=male|female` | character | `PresetAvatarsResponse` |
| GET | `/characters/{character_id}/public-profile` | character | `PublicCharacterProfileResponse` |
| GET | `/characters/me/settings` | character | `CharacterSettingsResponse` |

### Events

```text
account.authenticated
character.created
character.profile_updated
character.settings_updated
```

### Main errors

```text
TELEGRAM_AUTH_INVALID
NICKNAME_INVALID
NICKNAME_LOCKED
GENDER_LOCKED
GENDER_BOT_FORBIDDEN
GEO_CONSENT_REQUIRED
STATUS_REQUIRED
```

## 3.1 status-selection

Onboarding requires a starting status, but status topics, status update and custom-status gate are owned by `status-selection`.

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/characters/me/status` | character | yes | `SetCharacterStatusRequest` | `CharacterSocialStateResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/status-topics` | character | `StatusTopicsResponse` |

### Events

```text
character.status_updated
```

### Main errors

```text
STATUS_REQUIRED
CUSTOM_STATUS_LOCKED
```

## 4. map-presence

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/presence/location-reports` | character | no | `LocationReportRequest` | `LocationReportDecisionResponse` |
| POST | `/presence/force-location-check` | character | no | `ForceLocationCheckRequest` | `VerifiedLocationCheckResponse` |
| PATCH | `/characters/me/visibility` | character | yes | `SetVisibilityRequest` | `CharacterSocialStateResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/presence/me` | character | `CharacterPresenceResponse` |
| GET | `/map/characters?bbox&zoom&limit=30` | character | `MapCharactersResponse` |
| GET | `/map/spots?bbox&zoom` | character | `MapSpotsResponse` |

### Defaults

```text
active update: 3 / 5 / 10 / 15 sec, default 10 sec
background update: 300 sec
offline marker: 5-60 min, default 5 min
max visible characters per viewport: 30
max movement speed: 300 km/h
```

### Freshness defaults

```text
glade/chat: verified_location <= 30 sec
district/spot: verified_location <= 30-60 sec
friendship/family/handshake/mini-game: verified_location <= 10 sec
```

### Accuracy defaults

```text
map display: <= 150 m
glade/chat: <= 50 m
district: <= 100 m, stricter near boundary
handshake/friendship: <= 10 m
```

### Retention defaults

```text
location_reports_recent: 72 hours
location_anomaly_events: 180 days
```

### Events

```text
character.location_updated
character.location_suspicious_reported
character.visibility_updated
map.marker_updated
```

### Main errors

```text
LOCATION_DENIED
LOCATION_STALE
LOCATION_ACCURACY_LOW
LOCATION_SUSPICIOUS
LOCATION_RATE_LIMITED
MAP_VIEWPORT_TOO_DENSE
```

## 5. geo-zones-and-spots

### User queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/geo/cities` | character | `CitiesResponse` |
| GET | `/geo/districts?bbox&city_id` | character | `DistrictsResponse` |
| GET | `/geo/spots?bbox` | character | `SpotsResponse` |
| GET | `/geo/spots/{spot_id}` | character | `SpotDetailsResponse` |

`SpotDetailsResponse` depends on distance. If the spot is outside the user's glade, only full name and description are returned. If the spot is within glade, all MVP options are returned.

### Admin commands

Owner annotation: `/admin/geo/*` endpoints are owned by `admin-geo-and-roles` presentation/application layers. They must call or reuse `geo-zones-and-spots` validation contracts for GeoZone/District/Spot invariants.

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/admin/geo/cities` | admin | yes | `CreateCityRequest` | `CityResponse` |
| PATCH | `/admin/geo/cities/{city_id}` | admin | yes | `UpdateCityRequest` | `CityResponse` |
| POST | `/admin/geo/cities/{city_id}/disable` | admin | yes | `DisableCityRequest` | `CityResponse` |
| POST | `/admin/geo/districts` | admin | yes | `CreateDistrictRequest` | `DistrictResponse` |
| PATCH | `/admin/geo/districts/{district_id}` | admin | yes | `UpdateDistrictRequest` | `DistrictResponse` |
| POST | `/admin/geo/districts/{district_id}/disable` | admin | yes | `DisableDistrictRequest` | `DistrictResponse` |
| POST | `/admin/geo/spots` | admin | yes | `CreateSpotRequest` | `SpotResponse` |
| PATCH | `/admin/geo/spots/{spot_id}` | admin | yes | `UpdateSpotRequest` | `SpotResponse` |
| POST | `/admin/geo/spots/{spot_id}/disable` | admin | yes | `DisableSpotRequest` | `SpotResponse` |

### Admin queries

Owner annotation: `/admin/geo/locations*` queries are owned by `admin-geo-and-roles` and may read geo-domain state through explicit admin/read contracts.

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/admin/geo/locations?city_id&district_id` | admin/moderator | `AdminLocationsResponse` |
| GET | `/admin/geo/locations/{location_id}` | admin/moderator | `AdminLocationDetailsResponse` |

### Events

```text
geo_zone.created
geo_zone.updated
district.created
district.updated
spot.created
spot.updated
spot.disabled
```

### Main errors

```text
GEO_GEOMETRY_INVALID
SPOT_SHORT_CODE_INVALID
SPOT_SHORT_CODE_TAKEN
SPOT_NOT_IN_GLADE
ADMIN_ONLY
```

## 6. glade-chat

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/glade-chats` | character | yes | `CreateGladeChatRequest` | `GladeChatResponse` |
| POST | `/glade-chats/{chat_id}/messages` | character | yes | `SendGladeMessageRequest` | `ChatMessageResponse` |
| POST | `/glade-chats/{chat_id}/close-prompt/respond` | leader | yes | `RespondGladeClosePromptRequest` | `GladeChatResponse` |
| POST | `/glade-chats/{chat_id}/pin` | leader | yes | `PinGladeChatRequest` | `GladeChatResponse` |
| PATCH | `/glade-chats/{chat_id}/leader` | leader | yes | `TransferGladeLeaderRequest` | `GladeChatResponse` |
| POST | `/glade-chats/{chat_id}/participants/{character_id}/remove` | leader/guard | yes | `RemoveGladeParticipantRequest` | `GladeChatResponse` |
| POST | `/glade-chats/{chat_id}/private` | leader | yes | `MakeGladeChatPrivateRequest` | `GladeChatResponse` |
| POST | `/glade-chats/{chat_id}/invites` | leader/guard | yes | `CreateGladeInviteRequest` | `GladeInviteResponse` |
| POST | `/glade-chats/{chat_id}/invites/{invite_id}/approve` | guard | yes | `ApproveGladeInviteRequest` | `GladeInviteResponse` |
| DELETE | `/glade-chats/{chat_id}` | leader | yes | `DeleteGladeChatRequest` | `GladeChatResponse` |
| POST | `/media/chat-images` | character | yes | `UploadChatImageRequest` | `ChatImageUploadResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/glade-chats/visible?bbox&zoom` | character | `VisibleGladeChatsResponse` |
| GET | `/glade-chats/{chat_id}` | character | `GladeChatDetailsResponse` |
| GET | `/glade-chats/{chat_id}/messages?cursor` | character | `ChatMessagesResponse` |
| GET | `/glade-chats/{chat_id}/participants` | character | `GladeParticipantsResponse` |

### Events

```text
glade_chat.created
glade_chat.activated
glade_chat.message_sent
glade_chat.close_prompt_started
glade_chat.closed
glade_chat.pinned
glade_chat.privacy_changed
glade_chat.leader_transferred
glade_chat.participant_removed
```

### Main errors

```text
GLADE_NOT_VISIBLE
GLADE_WRITE_FORBIDDEN
GLADE_MESSAGE_TOO_LONG
GLADE_MEDIA_INVALID
GLADE_MEDIA_EXPIRED
GLADE_PIN_LIMIT_REACHED
GLADE_LEADER_ONLY
GLADE_GUARD_ONLY
GLADE_INVITE_APPROVALS_REQUIRED
```

## 7. whisper-chat

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/whispers` | character | yes | `CreateWhisperRequest` | `WhisperChatResponse` |
| POST | `/whispers/{whisper_id}/messages` | character | yes | `SendWhisperMessageRequest` | `ChatMessageResponse` |
| POST | `/whispers/{whisper_id}/end` | participant | yes | `EndWhisperRequest` | `WhisperChatResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/whispers/{whisper_id}/messages?cursor` | participant | `ChatMessagesResponse` |

Staff access to whisper bodies is not available through the normal participant endpoint. Operational access requires an active case grant or break-glass scope and must use the bounded moderator/admin context endpoints from section 12.

### Events

```text
whisper.created
whisper.message_sent
whisper.ended
```

### Main errors

```text
WHISPER_TARGET_NOT_IN_GLADE
WHISPER_ALREADY_ACTIVE
WHISPER_ACCESS_DENIED
```

## 8. district-chat

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/districts/{district_id}/chat/messages` | character | yes | `SendDistrictMessageRequest` | `ChatMessageResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/districts/current` | character | `CurrentDistrictResponse` |
| GET | `/districts/{district_id}/chat/messages?cursor` | character | `ChatMessagesResponse` |

### Events

```text
district_chat.message_sent
district.presence_entered
district.presence_left
```

### Main errors

```text
DISTRICT_NOT_FOUND
DISTRICT_WRITE_FORBIDDEN
LOCATION_NOT_IN_DISTRICT
```

## 9. friendship

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/friendship/requests` | character | yes | `CreateFriendshipRequest` | `FriendshipRequestResponse` |
| POST | `/friendship/requests/{request_id}/confirm` | character | yes | `ConfirmFriendshipRequest` | `FriendshipResponse` |
| POST | `/friends/{friend_character_id}/remove` | premium/admin | yes | `RemoveFriendRequest` | `FriendshipResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/friendship/progress?character_id={id}&chat_id={id}` | character | `FriendshipProgressResponse` |
| GET | `/friends` | character | `FriendsResponse` |

Friendship actions require a just-in-time `force-location-check` with freshness <= 10 sec and handshake distance <= 5 m.

### Events

```text
friendship.progress_updated
friendship.requested
friendship.established
friendship.removed
```

### Main errors

```text
FRIENDSHIP_PROGRESS_INSUFFICIENT
FRIENDSHIP_NOT_IN_SAME_GLADE_CHAT
HANDSHAKE_DISTANCE_REQUIRED
LOCATION_FRESHNESS_REQUIRED
FRIEND_REMOVE_PREMIUM_REQUIRED
```

## 10. family-foundation-and-governance

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/families` | character | yes | `CreateFamilyRequest` | `FamilyResponse` |
| POST | `/families/{family_id}/invites` | elder | yes | `CreateFamilyInviteRequest` | `FamilyInviteResponse` |
| POST | `/families/{family_id}/invites/{invite_id}/accept` | invited character | yes | `AcceptFamilyInviteRequest` | `FamilyMemberResponse` |
| POST | `/families/{family_id}/invites/{invite_id}/reject` | invited character | yes | `RejectFamilyInviteRequest` | `FamilyInviteResponse` |
| POST | `/families/{family_id}/leave-requests` | member | yes | `CreateFamilyLeaveRequest` | `FamilyMemberResponse` |
| DELETE | `/families/{family_id}/leave-requests/me` | member | yes | `CancelFamilyLeaveRequest` | `FamilyMemberResponse` |
| POST | `/families/{family_id}/votes` | elder | yes | `CreateFamilyVoteRequest` | `FamilyVoteResponse` |
| POST | `/families/{family_id}/votes/{vote_id}/ballots` | elder | yes | `CastFamilyVoteRequest` | `FamilyVoteResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/families/{family_id}` | character | `FamilyResponse` |
| GET | `/families/check-founders?character_ids=...` | character | `FamilyFounderCheckResponse` |
| GET | `/families/{family_id}/members` | member/admin | `FamilyMembersResponse` |
| GET | `/families/{family_id}/votes` | elder/admin | `FamilyVotesResponse` |

### Name and tag defaults

```text
family.name: 3-32 chars, globally unique after normalization
family.tag: 2-5 chars, uppercase Latin + digits, globally unique
reserved words forbidden: admin, state, bot, null, system, gov
```

### Founder full-mesh rule

For 5 founders, all 10 pairs must have `Friendship.state = established`.

### Events

```text
family.created
family.invite_created
family.invite_rejected
family.invite_expired
family.member_joined
family.leave_requested
family.member_left
family.vote_created
family.vote_cast
family.vote_approved
family.vote_rejected
```

### Main errors

```text
FAMILY_NAME_INVALID
FAMILY_NAME_TAKEN
FAMILY_TAG_INVALID
FAMILY_TAG_TAKEN
FAMILY_FOUNDERS_COUNT_INVALID
FAMILY_FOUNDERS_NOT_FULL_MESH
FAMILY_FOUNDERS_NOT_IN_HANDSHAKE_DISTANCE
FAMILY_ELDER_ONLY
FAMILY_LEAVE_ALREADY_REQUESTED
```

## 11. congress-chat

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/families/{family_id}/congress/messages` | active family elder | yes | `SendCongressMessageRequest` | `ChatMessageResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/families/{family_id}/congress/messages?cursor` | active family elder | `ChatMessagesResponse` |

Staff access to congress chat bodies is not available through the normal member endpoint. Compliance/export or break-glass access requires a bounded case grant and audit scope from section 12.

### Events

```text
congress.message_sent
```

### Main errors

```text
CONGRESS_ACCESS_DENIED
FAMILY_MEMBERSHIP_REQUIRED
```

## 12. moderation-and-safety

### User commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/reports` | character | yes | `CreateReportRequest` | `ReportResponse` |
| POST | `/blocks` | character | yes | `CreateBlockRequest` | `BlockResponse` |
| DELETE | `/blocks/{blocked_character_id}` | character | yes | `RemoveBlockRequest` | `BlockResponse` |

### User queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/blocks` | character | `BlocksResponse` |

### Moderator/admin commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| PATCH | `/admin/reports/{report_id}` | moderator/admin | yes | `UpdateReportStatusRequest` | `ReportResponse` |
| POST | `/admin/reports/{report_id}/context-grants` | moderator/admin | yes | `CreateReportContextGrantRequest` | `ModerationCaseGrantResponse` |
| PATCH | `/admin/accounts/{account_id}/roles` | admin | yes | `UpdateAccountRolesRequest` | `AccountResponse` |
| PATCH | `/admin/characters/{character_id}/gender` | admin | yes | `AdminUpdateGenderRequest` | `CharacterProfileResponse` |
| PATCH | `/admin/characters/{character_id}/enlightened` | admin | yes | `SetEnlightenedRequest` | `CharacterSocialStateResponse` |

### Moderator/admin queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/admin/reports?status=open` | moderator/admin | `ReportsResponse` |
| GET | `/admin/reports/{report_id}` | moderator/admin | `ReportDetailsResponse` |
| GET | `/admin/reports/{report_id}/context-chats` | moderator/admin | `ReportContextChatsResponse` |
| GET | `/admin/reports/{report_id}/context-chats/{grant_id}/messages?conversation_type&conversation_id&cursor` | moderator/admin with active grant | `AdminCaseChatMessagesResponse` |
| GET | `/admin/chat-search?reason_code&q&chat_type&from&to` | admin | `AdminChatSearchResponse` |

`/admin/chat-search` searches retained `glade`, `whisper`, `district` and `congress` text history for admins. Requests must include allowlisted `reason_code` (`safety_investigation`, `user_support`, `abuse_prevention`, `legal_request`, `system_debug`) and non-empty `q`; matching is case-insensitive, max `20` matches are returned, and each match includes at most `10` messages before plus `10` after in the same conversation. DTOs must apply sensitive redaction. Audit is mandatory and must not store raw query text, query hash, message bodies, text excerpts, media content or returned context content. Moderator read/search remains available only through report/case grant endpoints such as `/admin/reports/{report_id}/context-chats/{grant_id}/messages`.

### Events

```text
report.created
report.status_updated
character.blocked
character.unblocked
account.roles_updated
character.enlightened_updated
```

### Main errors

```text
REPORT_DESCRIPTION_REQUIRED
REPORT_TARGET_REQUIRED
BLOCK_SELF_FORBIDDEN
ADMIN_ONLY
MODERATOR_ONLY
```

## 13. local-minigame-foundation

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/mini-games/rooms` | character | yes | `CreateMiniGameRoomRequest` | `MiniGameRoomResponse` |
| POST | `/mini-games/rooms/{room_id}/join` | character | yes | `JoinMiniGameRoomRequest` | `MiniGameRoomResponse` |
| POST | `/mini-games/rooms/{room_id}/start` | participant | yes | `StartMiniGameRoomRequest` | `MiniGameSessionResponse` |
| POST | `/mini-games/rooms/{room_id}/leave` | participant | yes | `LeaveMiniGameRoomRequest` | `MiniGameRoomResponse` |
| POST | `/mini-games/sessions/{session_id}/cancel` | participant/admin | yes | `CancelMiniGameSessionRequest` | `MiniGameSessionResponse` |

### Queries

| Method | Path | Auth | Response DTO |
| --- | --- | --- | --- |
| GET | `/mini-games/definitions` | character | `MiniGameDefinitionsResponse` |
| GET | `/mini-games/rooms/{room_id}` | participant | `MiniGameRoomResponse` |
| GET | `/mini-games/sessions/{session_id}` | participant | `MiniGameSessionResponse` |

Mini-game room creation/join requires `verified_location` freshness <= 10 sec. If a participant has `trust_level = restricted`, the UI displays warnings but MVP does not block participation.

### Events

```text
mini_game.room_created
mini_game.participant_joined
mini_game.started
mini_game.cancelled
mini_game.completed
```

### Main errors

```text
MINI_GAME_NOT_AVAILABLE
MINI_GAME_LOCATION_REQUIRED
MINI_GAME_SOCIAL_SPOT_REQUIRED
MINI_GAME_ROOM_FULL
MINI_GAME_PARTICIPANT_REQUIRED
```

## 14. telegram-notifications

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/telegram/webhook` | Telegram secret | no | `TelegramWebhookRequest` | `TelegramWebhookResponse` |

`TelegramWebhookRequest` accepts only Telegram update objects with required numeric safe-integer `update_id >= 0`. Missing, nonnumeric or invalid `update_id` returns `TELEGRAM_WEBHOOK_INVALID` with the common public-safe error envelope. Duplicate or older already processed `update_id` values are acknowledged idempotently and do not dispatch again.

### Internal notification categories

```text
service_moderation
critical_social
```

The [Telegram notification contract](../.memory-bank/contracts/security-and-platform.md#telegram-notification-contract) defines the allowed categories and triggers. Only listed triggers may send notifications.

## 15. realtime-sse

### Commands

| Method | Path | Auth | operation_id | Request DTO | Response DTO |
| --- | --- | --- | --- | --- | --- |
| POST | `/realtime/map-viewport` | character | no | `SetRealtimeMapViewportRequest` | `RealtimeSubscriptionResponse` |

### Subscriptions

| Method | Path | Auth | Response |
| --- | --- | --- | --- |
| GET | `/realtime/sse?cursor={event_id}` | character | `text/event-stream` with `SseEventEnvelope` |

### SSE event groups

```text
character.*
map.*
glade_chat.*
whisper.*
district_chat.*
friendship.*
family.*
congress.*
report.*
mini_game.*
```

### Reconnect rule

Client reconnects with last received `event_id` as cursor. If cursor is too old, server returns a resync-required event and client reloads current state through query endpoints.

### Main errors

```text
SSE_AUTH_REQUIRED
SSE_CURSOR_EXPIRED
REALTIME_VIEWPORT_INVALID
```

## 16. Still Open For Detailed Specs

1. Exact JSON schema for every DTO.
2. Exact serializer JSON schemas for SSE payloads remain open; initial event groups, payload allowlists and topic authorization are defined by `.memory-bank/contracts/security-and-platform.md` as `EventPayloadSpec` rows.
3. Exact chat search indexes and admin search UX; admin search policy is closed by `.memory-bank/contracts/security-and-platform.md` and `.memory-bank/runbooks/moderation-case-access.md`.
4. The [Telegram notification contract](../.memory-bank/contracts/security-and-platform.md#telegram-notification-contract) defines the MVP list. Future expansion requires a spec update.
5. Exact Telegram/WebView behavior for background location.
6. Exact retention behavior for text history after user-visible chat deletion.

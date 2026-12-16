# Review 05: API contracts vs handlers/clients

Дата: 2026-04-29

Scope: `doc/EndpointMap.md`, `.memory-bank/contracts/api-contract.md`, backend `presentation` handlers/route metadata, Mini App frontend clients/contracts, Web Admin frontend clients/contracts.

## Findings

### HIGH: EndpointMap и frontend описывают много endpoints без backend presentation handlers

Backend presentation сейчас содержит только часть контрактов: auth, status topics/current status, map characters, user spots, district send message, moderation/admin route contracts, Telegram webhook и realtime. При этом `EndpointMap` уже документирует полноценный API MVP, а frontend местами уже ссылается на эти endpoints. Это создает ложную route availability: клиент может быть собран против endpoint, которого backend presentation не предоставляет.

Refs:
- `doc/EndpointMap.md:126`-`doc/EndpointMap.md:141` документирует onboarding commands/queries: `/characters/me/profile`, `/characters/me/geo-consent`, `/characters/me/settings`, `/me`, `/onboarding/state`, `/avatars/presets`, `/characters/{character_id}/public-profile`.
- `frontend/src/features/onboarding/onboarding-flow.ts:213`-`frontend/src/features/onboarding/onboarding-flow.ts:238` реально вызывает `/api/v1/auth/telegram`, `/api/v1/me`, `/api/v1/onboarding/state`, `/api/v1/characters/me/profile`, `/api/v1/characters/me/geo-consent`.
- `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:13`-`backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:24` содержит только `/api/v1/auth/telegram` и `/api/v1/auth/logout`.
- `doc/EndpointMap.md:195`-`doc/EndpointMap.md:209` документирует presence/location/visibility/map endpoints, но backend presentation найден только для `/api/v1/map/characters` в `backend/src/slices/map-presence/presentation/map-characters.ts:11`-`backend/src/slices/map-presence/presentation/map-characters.ts:16`.
- `doc/EndpointMap.md:326`-`doc/EndpointMap.md:349` документирует glade endpoints; frontend contract ссылается на `/api/v1/glade-chats` и `/api/v1/glade-chats/{chat_id}/messages` в `frontend/src/features/glade-chat/glade-chat.ts:212`-`frontend/src/features/glade-chat/glade-chat.ts:217`; backend presentation handler для glade отсутствует.
- `doc/EndpointMap.md:448`-`doc/EndpointMap.md:459` документирует friendship endpoints; frontend contract ссылается на них в `frontend/src/features/friendship/friendship.ts:140`-`frontend/src/features/friendship/friendship.ts:170`; backend presentation handler для friendship отсутствует.
- `doc/EndpointMap.md:486`-`doc/EndpointMap.md:503` документирует family/family-governance endpoints; frontend contract ссылается на них в `frontend/src/features/family/family.ts:164`-`frontend/src/features/family/family.ts:210` и `frontend/src/features/family-governance/family-governance.ts:102`-`frontend/src/features/family-governance/family-governance.ts:133`; backend presentation handlers для family/family-governance отсутствуют.
- `doc/EndpointMap.md:636`-`doc/EndpointMap.md:650` документирует mini-game endpoints; frontend contract ссылается на commands в `frontend/src/features/mini-games/mini-game-room.ts:453`-`frontend/src/features/mini-games/mini-game-room.ts:464`; backend presentation handler для mini-games отсутствует.

### HIGH: Есть backend/frontend routes без документированного endpoint в EndpointMap

Несколько route contracts уже появились в коде или frontend, но отсутствуют в `EndpointMap`. Это риск для API governance: endpoint может стать фактическим контрактом без source-of-truth записи.

Refs:
- `/api/v1/auth/logout` есть в backend route metadata `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:20`-`backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:24`, но отсутствует в `doc/EndpointMap.md:126`-`doc/EndpointMap.md:141`.
- `/api/v1/admin/geo/cities/{city_id}/disable` есть в backend `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:37`-`backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:39` и frontend-admin `frontend-admin/src/features/geo/index.ts:65`-`frontend-admin/src/features/geo/index.ts:75`, но `EndpointMap` для admin geo cities документирует только create/update в `doc/EndpointMap.md:282`-`doc/EndpointMap.md:291`.
- `/api/v1/admin/reports/{report_id}/context-grants` есть в backend `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:32`-`backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:34`, но отсутствует в moderation endpoint table `doc/EndpointMap.md:590`-`doc/EndpointMap.md:608`.
- `/api/v1/families/{family_id}/invites/{invite_id}/reject` есть во frontend contract `frontend/src/features/family/family.ts:189`-`frontend/src/features/family/family.ts:194`, но `EndpointMap` документирует accept и не документирует reject в `doc/EndpointMap.md:488`-`doc/EndpointMap.md:495`.

### HIGH: Moderation/admin report route set не совпадает с EndpointMap

`EndpointMap` описывает list/detail/context-chats surface, а backend route metadata описывает grant creation и direct messages read, но не list/detail/context-chats listing. Это ломает ожидаемый moderator/admin flow: нельзя однозначно понять, должен ли клиент сначала получить список conversations через `/context-chats` или создать grant через недокументированный `/context-grants`.

Refs:
- `doc/EndpointMap.md:603`-`doc/EndpointMap.md:607` документирует `GET /admin/reports`, `GET /admin/reports/{report_id}`, `GET /admin/reports/{report_id}/context-chats`, `GET /admin/reports/{report_id}/context-chats/{grant_id}/messages`, `GET /admin/chat-search`.
- `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:28`-`backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:35` содержит `PATCH /admin/reports/{report_id}`, недокументированный `POST /admin/reports/{report_id}/context-grants` и `GET .../messages`; list/detail/context-chats listing handlers не найдены.
- `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:142`-`backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:187` требует `conversation_type` и `conversation_id` в query, что совпадает с documented messages endpoint, но не решает отсутствие documented grant creation/listing flow.

### MEDIUM: DTO shape drift для district chat message response

Common `ChatMessageDto` в `EndpointMap` задает поля `id`, `chat_type`, `chat_id`, `author_character_id`, `message_type`, `body`, `media_url`, `preview_text`, `created_at`, `revision`. Backend send response для district message возвращает nested `message.message_id`, без `id`, `chat_type`, `preview_text`, `media_url/media_expires_at`. Frontend read DTO и send response DTO тоже расходятся: read messages ждут common-like DTO, send response ждёт nested DTO.

Refs:
- `doc/EndpointMap.md:96`-`doc/EndpointMap.md:110` задает `ChatMessageDto`.
- `doc/EndpointMap.md:417`-`doc/EndpointMap.md:426` говорит, что district send возвращает `ChatMessageResponse`, а history возвращает `ChatMessagesResponse`.
- `backend/src/slices/district-chat/presentation/district-messages.ts:34`-`backend/src/slices/district-chat/presentation/district-messages.ts:49` определяет nested `DistrictMessageResponse`.
- `backend/src/slices/district-chat/presentation/district-messages.ts:89`-`backend/src/slices/district-chat/presentation/district-messages.ts:105` сериализует `message_id`, а не `id`, и не сериализует `chat_type`/`preview_text`.
- `frontend/src/features/district-chat/district-chat.ts:24`-`frontend/src/features/district-chat/district-chat.ts:44` ожидает common-like history DTO, а `frontend/src/features/district-chat/district-chat.ts:53`-`frontend/src/features/district-chat/district-chat.ts:68` ожидает nested send response.

### MEDIUM: SSE envelope shape отличается от EndpointMap

Документированный `SseEventEnvelope` использует `created_at` и не содержит `topic_key`. Backend realtime envelope использует `occurred_at` и добавляет `topic_key`. Это может быть нормальной внутренней детализацией, но сейчас это public SSE response body и оно не совпадает с документом.

Refs:
- `doc/EndpointMap.md:112`-`doc/EndpointMap.md:120` документирует `SseEventEnvelope`.
- `doc/EndpointMap.md:703`-`doc/EndpointMap.md:705` объявляет `GET /realtime/sse` как `text/event-stream` with `SseEventEnvelope`.
- `backend/src/platform/realtime-sse/index.ts:31`-`backend/src/platform/realtime-sse/index.ts:38` определяет backend `SseEventEnvelope` с `topic_key` и `occurred_at`.
- `backend/src/platform/realtime-sse/index.ts:414`-`backend/src/platform/realtime-sse/index.ts:424` сериализует backend shape.

### MEDIUM: Admin geo documented details route отсутствует в backend/frontend, а city disable наоборот существует только в code/frontend

Admin geo surface частично разошелся: `EndpointMap` документирует location details route, но backend/frontend expose только list locations. Одновременно code/frontend expose disable city, которого нет в doc.

Refs:
- `doc/EndpointMap.md:297`-`doc/EndpointMap.md:300` документирует `GET /admin/geo/locations` и `GET /admin/geo/locations/{location_id}`.
- `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:46` содержит только `listLocations`.
- `frontend-admin/src/features/geo/index.ts:65`-`frontend-admin/src/features/geo/index.ts:75` содержит только `locations`, без details route.
- `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:37`-`backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:39` и `frontend-admin/src/features/geo/index.ts:66`-`frontend-admin/src/features/geo/index.ts:68` содержат city disable route, отсутствующий в `doc/EndpointMap.md:282`-`doc/EndpointMap.md:291`.

### MEDIUM: Success status codes не закреплены в EndpointMap, а handlers уже расходятся по 200/201/204

Пользовательский API contract требует declared response DTO, errors и operation_id, но не требует explicit success status. В коде уже есть разные решения: create report/block/admin city возвращают `201`, district message send возвращает `200`, logout возвращает `204`. Без явного status-code contract frontend и tests будут закреплять случайные implementation choices.

Refs:
- `.memory-bank/contracts/api-contract.md:10`-`.memory-bank/contracts/api-contract.md:15` требует endpoint declaration, но не упоминает success status codes.
- `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:44`-`backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:70` возвращает `201` для report/block creation.
- `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:93`-`backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:107` возвращает `201` для create city и `200` для update/disable.
- `backend/src/slices/district-chat/presentation/district-messages.ts:60`-`backend/src/slices/district-chat/presentation/district-messages.ts:83` возвращает `200` для `POST /districts/{district_id}/chat/messages`.
- `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:115`-`backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:120` возвращает `204` для logout, который не документирован.

### LOW: Route metadata не всегда одинаково отражает operation_id naming

В документах public поле называется `operation_id`, а backend route metadata использует `operationId` как boolean-флаг. Это допустимо как internal naming, но metadata местами неполная: `statusTopicsRoute` не содержит `operationId: false`, realtime routes тоже не содержат explicit operationId flag. Если route metadata используется как source для contract tests/OpenAPI, это даст неполную карту.

Refs:
- `doc/EndpointMap.md:38`-`doc/EndpointMap.md:50` задает public `operation_id` rules.
- `backend/src/slices/status-selection/presentation/current-status.ts:12`-`backend/src/slices/status-selection/presentation/current-status.ts:17` явно задает `operationId: true` для status mutation.
- `backend/src/slices/status-selection/presentation/status-topics.ts:3`-`backend/src/slices/status-selection/presentation/status-topics.ts:7` не задает `operationId: false`.
- `backend/src/platform/realtime-sse/index.ts:18`-`backend/src/platform/realtime-sse/index.ts:29` не задает `operationId: false` для SSE и map viewport, хотя `EndpointMap` указывает no для `/realtime/map-viewport` в `doc/EndpointMap.md:697`-`doc/EndpointMap.md:705`.

## Documented endpoints без найденных backend presentation handlers

Крупные группы:
- Onboarding/account: `/me`, `/onboarding/state`, `/avatars/presets`, `/characters/me/profile`, `/characters/me/geo-consent`, `/characters/me/settings`, `/characters/{character_id}/public-profile`.
- Presence/map: `/presence/location-reports`, `/presence/force-location-check`, `/characters/me/visibility`, `/presence/me`, `/map/spots`.
- Geo: `/geo/cities`, `/geo/districts`.
- Glade: вся группа `/glade-chats*` и `/media/chat-images`.
- Whisper: вся группа `/whispers*`.
- District: read endpoints `/districts/current`, `/districts/{district_id}/chat/messages?cursor`.
- Friendship: вся группа `/friendship/*` и `/friends*`.
- Family/family governance/congress: вся группа `/families*` кроме frontend-only contracts.
- Moderation/admin: `GET /blocks`, `GET /admin/reports`, `GET /admin/reports/{report_id}`, `GET /admin/reports/{report_id}/context-chats`.
- Mini-games: вся группа `/mini-games*`.

## Handlers/client routes без найденного documented endpoint

- `POST /api/v1/auth/logout`: backend handler есть, EndpointMap отсутствует.
- `POST /api/v1/admin/geo/cities/{city_id}/disable`: backend и frontend-admin есть, EndpointMap отсутствует.
- `POST /api/v1/admin/reports/{report_id}/context-grants`: backend есть, EndpointMap отсутствует.
- `POST /api/v1/families/{family_id}/invites/{invite_id}/reject`: frontend contract есть, EndpointMap отсутствует.

## Notes

- Error envelopes в найденных handlers в целом соответствуют common shape `{ error: { code, message, details }, trace_id }`.
- Auth requirements в route metadata в целом совпадают по смыслу (`character`, `admin`, `moderator/admin`, `telegram-secret`), но realtime использует implementation label `character-session`, а docs используют `character`.
- Главный риск сейчас не в одном конкретном DTO, а в том, что `EndpointMap` выглядит как доступный API, тогда как большая часть backend presentation остается contract-only или отсутствует.

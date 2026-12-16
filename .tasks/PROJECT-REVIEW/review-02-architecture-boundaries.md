# Review 02: Architecture Boundaries

Дата: 2026-04-29

Scope: границы по `doc/ARCHITECTURE.md`: slices, contours, shared/platform usage, cross-slice calls, admin/search adapters, realtime, auth.

## Finding 1 - HIGH - `map-presence` стал скрытым shared geo/location пакетом

Refs:
- `backend/src/slices/map-presence/domain/location-decision.ts:1`
- `backend/src/slices/map-presence/domain/location-decision.ts:117`
- `backend/src/slices/glade-chat/domain/glade-visibility.ts:1`
- `backend/src/slices/whisper-chat/domain/whisper-rules.ts:6`
- `backend/src/slices/district-chat/application/district-message-command.ts:1`
- `backend/src/slices/geo-zones-and-spots/application/user-spot-query.ts:1`
- `backend/src/slices/family-foundation/domain/family-creation.ts:1`

Проблема: `LocationState`, `LocationSnapshot` и `distanceMeters` лежат в домене `map-presence`, но используются как общие примитивы в `glade-chat`, `whisper-chat`, `district-chat`, `geo-zones-and-spots` и `family-foundation`.

Почему это drift: `doc/ARCHITECTURE.md:221-246` разрешает shared/platform только для safe geo primitives и запрещает shared business logic по умолчанию. Сейчас общий geo/location контракт живет внутри product slice `map-presence`, из-за чего другие slices зависят от его domain implementation, а не от явного boundary contract или `platform/geo` primitive.

Риск: изменение location decision внутри `map-presence` может сломать chat/family/geo slices. Это также размывает ownership: неясно, где находится общий контракт exact-action evidence и безопасная формула distance.

Рекомендация: не переносить всё в широкий shared слой. Минимально выделить только технические primitives (`LocationPoint`, `distanceMeters`) в `platform/geo` или явный boundary contract; slice-specific `LocationSnapshot`/`LocationState` оставить за `map-presence` и передавать в другие slices через application input DTO/read-model contracts.

## Finding 2 - MEDIUM - chat slices зависят от admin/moderation slices через operational adapters

Refs:
- `backend/src/slices/glade-chat/infrastructure/glade-admin-search-adapter.ts:1`
- `backend/src/slices/glade-chat/infrastructure/glade-admin-search-adapter.ts:5`
- `backend/src/slices/whisper-chat/infrastructure/whisper-operational-access-adapter.ts:1`
- `backend/src/slices/whisper-chat/infrastructure/whisper-operational-access-adapter.ts:5`
- `backend/src/slices/congress-chat/infrastructure/congress-operational-access-adapter.ts:1`
- `backend/src/slices/congress-chat/infrastructure/congress-operational-access-adapter.ts:5`

Проблема: `glade-chat`, `whisper-chat` и `congress-chat` импортируют типы `AdminChatSearchMessageRecord` / `AdminChatSearchRepository` из `admin-geo-and-roles`, а также `ModerationContextMessagesAdapter` из `moderation-and-safety`.

Почему это drift: по `doc/ARCHITECTURE.md:43-47` cross-slice access должен идти через явные contracts/interfaces или read models. По `.memory-bank/architecture/slice-boundaries.md:14-16` cross-slice reads идут через query contracts/read models, shared code ограничен platform primitives. Сейчас operational contracts физически принадлежат product/ops slices, поэтому chat slices получают обратную зависимость на admin/moderation implementation surface.

Риск: admin/moderation DTO-решения начинают диктовать shape инфраструктуры chat slices. При добавлении нового operational surface появится еще один adapter на каждый chat slice, и coupling будет расти.

Рекомендация: вынести только contract-типы operational chat access в нейтральный boundary location: например `backend/src/platform` только если это технический adapter contract без бизнес-правил, либо отдельный explicit contracts module. Admin/moderation application должны потреблять эти contracts, а chat slices должны предоставлять реализации без импорта admin/moderation slice index.

## Finding 3 - MEDIUM - `/admin/chat-search` объявляет `district`, но `district-chat` не предоставляет adapter

Refs:
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:3`
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:7`
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:129`
- `backend/src/slices/district-chat/index.ts:1`
- `backend/src/slices/district-chat/index.ts:51`

Проблема: admin chat search contract включает `district`, но среди `district-chat` exports нет `DistrictAdminChatSearchRepository` или аналогичного operational access adapter. Такие adapters есть для `glade`, `whisper`, `congress`, но не для district.

Почему это drift: `doc/ARCHITECTURE.md:85-87` и `.memory-bank/contracts/security-and-platform.md:45` говорят, что admin search/read покрывает retained `glade`, `whisper`, `district`, `congress` text. Текущий backend contract заявляет четыре типа, но slice-owned реализация есть только для трех.

Риск: интеграция `/admin/chat-search` выглядит полной по типам, но district history фактически легко выпадает из operational contour. Это скрытая неполнота boundary adapter layer.

Рекомендация: либо добавить district-owned adapter в `district-chat`, либо явно пометить `district` как unsupported до реализации. Лучше не держать заявленный chat type без source adapter.

## Finding 4 - MEDIUM - admin chat search держит retention policy для всех chat slices внутри admin slice

Refs:
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:265`
- `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:275`
- `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts:205`
- `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts:230`

Проблема: retention для `whisper` (`90 days`) и остальных chat types (`365 days`) реализован в `admin-geo-and-roles` и повторен в `moderation-and-safety`.

Почему это drift: retention задан security/platform contract, но это не admin business rule. Admin и moderation contours должны применять policy, а не владеть копиями policy по всем chat slices. Сейчас одинаковая логика дублируется в двух operational slices.

Риск: при изменении retention один contour может быть обновлен, а другой останется со старым правилом. Это особенно опасно для whisper privacy и legal hold behavior.

Рекомендация: держать retention decision как один contract/helper на security/platform boundary или передавать retention eligibility из chat-owned repositories/read models. Не размножать per-chat retention в operational application services.

## Finding 5 - MEDIUM - congress migration кодирует family membership/elder invariants без совместного ownership metadata

Refs:
- `backend/src/db/migrations/0009_congress_chat.ts:6`
- `backend/src/db/migrations/0009_congress_chat.ts:25`
- `backend/src/db/migrations/0009_congress_chat.ts:47`
- `backend/src/db/migrations/0009_congress_chat.ts:65`
- `backend/src/db/migrations/0009_congress_chat.ts:77`

Проблема: migration `0009_congress_chat` объявляет `owningSlices: ["congress-chat"]`, но DB triggers напрямую проверяют `families.state`, `family_members.state` и `family_elders.state`.

Почему это drift: `congress-chat` может читать family membership по `.memory-bank/architecture/slice-boundaries.md:31`, но persistence-level invariant зависит от таблиц и lifecycle states `family-foundation`. Для `district-chat` похожая cross-slice DB coupling явно оформлена как boundary migration с двумя owning slices в `0005_district_chat.ts:6-7`; для congress такого маркера нет.

Риск: schema/state изменения в `family-foundation` могут сломать congress persistence без явного dependency marker. Boundary coupling будет незаметен для task planning и migration review.

Рекомендация: либо пометить migration как boundary-owned (`congress-chat` + `family-foundation`), либо вынести проверку access в application/read-model contract и оставить DB только referential integrity. Если DB guard остается, ownership metadata должен явно отражать cross-slice dependency.

## Finding 6 - LOW - `frontend/src/index.ts` не экспортирует часть уже существующих feature roots

Refs:
- `frontend/src/index.ts:11`
- `frontend/src/index.ts:19`
- `frontend/src/features/friendship/index.ts:1`
- `frontend/src/features/family/index.ts:1`
- `frontend/src/features/family-governance/index.ts:1`
- `frontend/src/features/glade-chat/index.ts:1`

Проблема: frontend root exports включают map, geo, onboarding, status, district-chat, mini-games, moderation, platform map/realtime. Но существующие `friendship`, `family`, `family-governance`, `glade-chat` feature roots не экспортируются из shell index.

Почему это drift: это не backend slice-boundary bug, но контур Telegram Mini App становится неполной навигационной точкой. `.memory-bank/architecture/codebase-baseline.md` уже отмечает частичную невключенность friendship root; теперь похожий риск виден шире.

Риск: тесты/потребители могут импортировать feature напрямую, обходя shell boundary. Это слабый сигнал hidden coupling в frontend composition.

Рекомендация: либо явно оставить эти features как unwired contract-only в shell metadata/docs, либо экспортировать их через root, когда contour composition считается готовой.

## Realtime/Auth notes

- Realtime backend в `backend/src/platform/realtime-sse/index.ts` в целом соответствует `doc/ARCHITECTURE.md:103-119`: держит SSE lifecycle, cursor, topic filtering, viewport subscription и не импортирует product slices.
- Auth/session в `backend/src/platform/auth/**` и onboarding presentation `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts` в целом соответствует cookie-first ADR/security contract: product slice использует platform auth primitives, raw token response body не виден.
- RBAC в `backend/src/platform/rbac/session-rbac.ts` выглядит как допустимый platform primitive, но при росте permission matrix стоит следить, чтобы туда не переехали slice-specific workflow decisions.

## Summary

Главный архитектурный drift: несколько product slices используют `map-presence` domain как общий geo/location/shared слой. Второй системный drift: operational admin/moderation contracts физически лежат в slices и импортируются chat slices, что создает обратные зависимости. Остальное ниже по риску: неполный district adapter для admin search, duplicated retention policy и неявный cross-slice ownership в congress migration.

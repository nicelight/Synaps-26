# Review 09: admin moderation / chat access

## Область
- Проверены admin chat search, moderation case grants, block graph, operational access для `glade`, `whisper`, `district`, `congress`.
- Код не изменялся.

## Findings

### High: `district` выпал из operational access, хотя контракт обещает все 4 типа чатов
- Файлы: `backend/src/slices/district-chat/index.ts:1-57`, `backend/src/slices/glade-chat/index.ts:83-88`, `backend/src/slices/whisper-chat/index.ts:20-25`, `backend/src/slices/congress-chat/index.ts:44-49`, `doc/EndpointMap.md:607-609`.
- Что не так: `/admin/chat-search` и runbook/EndpointMap обещают поиск по `glade`, `whisper`, `district`, `congress`, но slice `district-chat` не экспортирует аналога `create*AdminChatSearchRepository` и `create*ModerationContextMessagesAdapter`. Такие адаптеры есть для glade/whisper/congress, но не для district.
- Риск: модератор/admin могут считать district covered, а фактический путь для district-сообщений отсутствует или будет добавлен позже в обход общих redaction/audit/scope правил.

### High: audit фиксируется после фактического чтения сообщений
- Файлы: `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:117-150`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:72-87`, `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts:107-145`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:172-187`, `.memory-bank/runbooks/moderation-case-access.md:53-60`.
- Что не так: audit draft создаётся до/во время обработки, но `repository.listMessages` / `adapter.listMessages` реально читают private content до `commitAuditEvents`. Если audit storage падает, ответ не вернётся, но чтение уже произошло без durable audit record.
- Риск: audit-on-read не гарантирован для private chat bodies; это слабее runbook-правила “audit event before content retrieval or in same transaction”.

### Medium: `compliance_export` grant есть в DB, но почти не ограничен
- Файлы: `backend/src/db/migrations/0010_moderation_and_safety.ts:36-53`, `backend/src/db/migrations/0010_moderation_and_safety.ts:54-61`, `.memory-bank/contracts/security-and-platform.md:70-78`.
- Что не так: таблица разрешает `grant_type IN ('report_context', 'compliance_export')`, но trigger сразу выходит для любого не `report_context`. Для `compliance_export` нет DB-проверки TTL `7 days`, bounded scope semantics, admin/compliance owner или reason policy. При этом `report_id` всё равно `NOT NULL`, что выглядит как недоделанный режим.
- Риск: будущий repository/direct SQL сможет создать слишком широкий или долгий compliance grant, а наличие enum-значения создаёт ложное ощущение поддержанной политики. Это ещё и KISS-нарушение: тип есть, полноценной реализации нет.

### Medium: admin chat search пишет один общий audit event, а не отдельные query/content-view события
- Файлы: `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:83-90`, `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:196-223`, `.memory-bank/contracts/security-and-platform.md:45-54`, `.memory-bank/runbooks/moderation-case-access.md:63-70`.
- Что не так: контракт требует audit metadata для каждой query и каждого content view. Реализация создаёт один `admin.chat_search_performed` с reason/chat_types/counts/time window, но не различает query execution и content view/read, хотя response сразу содержит message bodies/context.
- Риск: расследование не сможет отделить “поиск выполнен” от “контент реально просмотрен”; для sensitive whisper/congress это слабая forensic trail.

## Not Found
- Прямого broad moderator search не найдено: `admin.chat.search` требует admin permission (`backend/src/platform/rbac/session-rbac.ts:46-48`), moderator получает `ADMIN_ONLY`.
- Нормальные whisper/congress user paths остаются participant/member-only по проверенным файлам и тестам.
- В admin search DTO не возвращаются `verifiedLocation`, `telegramInitData`, `sessionToken` и media URL; явной утечки этих полей в response mapping не найдено (`backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:175-193`).
- Block graph для map visibility учитывает обе стороны блока и shared conversation exception (`backend/src/slices/moderation-and-safety/domain/moderation.ts:131-150`, `backend/src/slices/map-presence/application/viewport-character-query.ts:116-118`); явного bypass по этому месту не найдено.

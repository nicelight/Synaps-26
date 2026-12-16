# Review 01: согласованность Memory Bank, specs, backlog и EndpointMap

Дата: 2026-04-29

Scope: `.memory-bank/`, `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`, `doc/PRD.md`, backlog/status docs. Runtime-код не изменялся и не ревьюился как источник product readiness.

## Итог

Вердикт: REJECT для заявлений о полной готовности MVP/backlog.

Главная проблема: документы одновременно говорят, что весь scheduler backlog завершен (`done=59`, ready/planned/blocked = 0), и что значимые части продукта остаются только контрактами, render models, in-memory/adapted foundations или вообще без HTTP endpoints, persistence, auth/session wiring, realtime transport и outbound delivery. Это делает backlog/status слой недостоверным как источник готовности продукта.

## Findings

### CRITICAL-01: Backlog объявляет все 59 задач done, но baseline прямо говорит, что много runtime capability не реализовано

Refs:
- `.memory-bank/tasks/backlog.md:14-21`
- `.memory-bank/tasks/backlog-w2.md:7-9`
- `.memory-bank/tasks/backlog-w3.md:7-10`
- `.memory-bank/architecture/codebase-baseline.md:30`
- `.memory-bank/architecture/codebase-baseline.md:36-44`
- `.memory-bank/architecture/codebase-baseline.md:46-48`

Что не сходится:
- Backlog router утверждает: `ready=0`, `planned=0`, `blocked=0`, `done=59`, все wave task cards `done`.
- W2/W3 утверждают, что нет ready/planned/blocked/in-progress задач.
- Codebase baseline одновременно фиксирует, что product behavior и HTTP endpoints в целом не реализованы, а по конкретным slices остаются незакрытые части: glade persistence/endpoints/realtime, friendship persistence/endpoints/auth, family endpoints/auth/congress, governance UI/endpoints/auth, congress UI/endpoints/auth/realtime, whisper messaging/UI/persistence/endpoints, district auth/realtime, Telegram outbound calls, UI framework/routing/provider wiring.

Почему это важно:
- `done` сейчас смешивает разные уровни: contract/domain/helper/test skeleton done и feature/API/product done.
- Автономный scheduler может ошибочно считать MVP завершенным, хотя пользовательские и admin flows не имеют полноценной runtime поверхности.

Рекомендация:
- Разделить статусы минимум на `contract_done`, `domain_done`, `adapter_done`, `runtime_integrated`, `production_ready`.
- Backlog `done` должен означать только тот scope, который реально закрыт. Для endpoint/runtime/product readiness нужны отдельные задачи и отдельные статусы.

### CRITICAL-02: FT-015 Outbound Notification Dispatch помечен done, но outbound matrix adapters явно deferred

Refs:
- `.memory-bank/tasks/backlog-w3.md:166-177`
- `.memory-bank/tasks/plans/IMPL-FT-015.md:12-20`
- `.memory-bank/tasks/plans/IMPL-FT-015.md:27-37`
- `.memory-bank/features/FT-015-telegram-notifications.md:15-22`
- `.memory-bank/features/FT-015-telegram-notifications.md:23-36`
- `.memory-bank/architecture/codebase-baseline.md:46`
- `.memory-bank/changelog.md:20`

Что не сходится:
- Plan `IMPL-FT-015` говорит: цель включает notification dispatch foundation, шаг 20: implement outbound dispatch for approved categories only, UAT: only matrix-approved categories send notifications.
- Task `TASK-FT015-002` называется `Outbound Notification Dispatch` и стоит `Status: done`.
- Result той же задачи говорит, что реализована только webhook DTO/dedup boundary, а `Matrix outbound category adapters remain intentionally deferred beyond this webhook dispatch-boundary task`.
- Codebase baseline говорит: `/telegram/webhook` foundation есть, outbound Telegram API calls отсутствуют.

Почему это важно:
- Это прямое противоречие между названием/планом/verification target и фактическим результатом.
- REQ-020 требует Telegram bot notifications for minimal critical categories; текущий status может создать ложное ожидание, что отправка уведомлений работает.

Рекомендация:
- Переименовать или переоценить `TASK-FT015-002` как `Telegram webhook update validation and dedup boundary`.
- Создать отдельную blocked/planned задачу для durable outbound delivery: category adapters, recipient resolution, Telegram API send, retries, failure metadata, opt-out/rate-limit enforcement.

### HIGH-03: Congress access противоречит PRD и architecture: family members vs elders only

Refs:
- `doc/PRD.md:449-460`
- `doc/ARCHITECTURE.md:91`
- `.memory-bank/requirements.md:32`
- `.memory-bank/features/FT-011-congress-chat.md:12-20`
- `doc/EndpointMap.md:545-557`
- `.memory-bank/contracts/data-model-contract.md:32`

Что не сходится:
- PRD говорит: доступ к `конгрессу` получают только члены семьи; пользователь с семьей сохраняет доступ, пока состоит в семье.
- Architecture slice table говорит: `Family-only chat`, main acceptance: active family member access.
- Requirements, FT-011, EndpointMap и data-model contract сузили доступ до active family elders only.

Почему это важно:
- Это не просто детализация, а изменение продуктового поведения: обычные члены семьи либо имеют доступ к congress, либо нет.
- Нельзя считать REQ/FT/EndpointMap согласованными с PRD без явного decision/ADR, который меняет доступ.

Рекомендация:
- Принять явное решение: `congress = all active family members` или `congress = elders only`.
- После решения синхронизировать PRD-derived specs, `doc/ARCHITECTURE.md`, REQ-016, FT-011, EndpointMap, data-model contract и tests.

### HIGH-04: REQ-016 отмечен verified, хотя сама реализация congress не имеет HTTP endpoints/UI/auth/realtime

Refs:
- `.memory-bank/requirements.md:69-70`
- `.memory-bank/features/FT-011-congress-chat.md:17-20`
- `.memory-bank/tasks/backlog-w2.md:257-280`
- `.memory-bank/architecture/codebase-baseline.md:40`
- `.memory-bank/architecture/codebase-baseline.md:97`

Что не сходится:
- RTM ставит `REQ-016` lifecycle = `verified`.
- Baseline говорит, что congress имеет domain/application contracts and persistence tests, но UI, HTTP endpoints, auth/session wiring и realtime transport остаются unimplemented.
- FT-011 acceptance и EndpointMap описывают пользовательский доступ к `/families/{family_id}/congress/messages`, но baseline не подтверждает полноценный API/runtime flow.

Почему это важно:
- `verified` выглядит как подтверждение требования целиком. По факту проверены contract/domain/security slices, а не end-to-end feature.

Рекомендация:
- Понизить REQ-016 до `planned` или ввести finer lifecycle: `contract_verified` vs `runtime_verified`.
- Добавить задачи на API endpoint, auth/session integration, UI/runtime wiring и realtime delivery для congress.

### HIGH-05: Spec backlog и EndpointMap говорят о незакрытых detailed specs, но backlog утверждает, что blockers отсутствуют

Refs:
- `.memory-bank/tasks/backlog.md:14-21`
- `.memory-bank/tasks/backlog.md:37-42`
- `.memory-bank/spec-backlog.md:21-28`
- `doc/EndpointMap.md:734-741`
- `.memory-bank/contracts/api-contract.md:53-61`

Что не сходится:
- Backlog говорит: blockers отсутствуют, planned/blocked = 0.
- Spec backlog все еще содержит P1 gaps: detailed DTO schemas, split state specs, UI interaction specs, Telegram/WebView background location ADR/research, detailed EventPayload JSON schemas.
- EndpointMap section `Still Open For Detailed Specs` оставляет открытыми exact JSON schema for every DTO, exact SSE serializer schemas, background location behavior и text retention after deletion.
- API contract требует перед endpoint implementation назвать DTO fields/redaction/auth/idempotency/events/errors/tests.

Почему это важно:
- Если endpoint/API/runtime работы реально завершены, эти P1 gaps должны быть закрыты или явно reframed.
- Если gaps не закрыты, backlog не должен говорить `blocked=0` для production/runtime readiness.

Рекомендация:
- Для каждого open item указать: `not needed for current contract-only tasks`, `blocks runtime integration`, `blocks production readiness`, или `closed by <doc/task>`.
- Не использовать `blocked=0` без scope qualifier.

### HIGH-06: Feature plans требуют endpoints/UI/persistence, но соответствующие done tasks закрыты без этих частей

Refs:
- `.memory-bank/tasks/plans/IMPL-FT-006.md:15-24`
- `.memory-bank/tasks/backlog-w2.md:86-96`
- `.memory-bank/architecture/codebase-baseline.md:43`
- `.memory-bank/tasks/plans/IMPL-FT-011.md:15-24`
- `.memory-bank/tasks/backlog-w2.md:257-280`
- `.memory-bank/architecture/codebase-baseline.md:40`
- `.memory-bank/tasks/plans/IMPL-FT-013.md:15-24`
- `.memory-bank/tasks/backlog-w3.md:92-116`
- `.memory-bank/architecture/codebase-baseline.md:42`

Что не сходится:
- IMPL-FT-006 планирует participant-only messages/end flow, DB migrations, frontend whisper UI. Backlog `TASK-FT006-002` done, но baseline говорит whisper messaging/UI/persistence/endpoints unimplemented.
- IMPL-FT-011 планирует persistence/endpoints/UI. Backlog FT-011 tasks done, но baseline говорит UI, HTTP endpoints, auth/session wiring, realtime unimplemented.
- IMPL-FT-013 планирует DB migrations and admin geo commands/UI/chat search. Backlog `TASK-FT013-003/004` done, но baseline уточняет, что chat persistence/indexes unimplemented, search uses in-memory/adapted records, and some admin geo result says no DB migration added.

Почему это важно:
- Implementation plans больше не являются надежной картой оставшейся работы.
- Done task cards не совпадают с собственными plans и с codebase baseline.

Рекомендация:
- Обновить IMPL docs до фактической декомпозиции: что было сделано как contract/render-model foundation, что осталось как runtime/API/persistence integration.
- Создать delta backlog для невыполненных частей.

### HIGH-07: Admin chat search/read слишком широко разрешен для MVP без отдельного production/privacy decision

Refs:
- `.memory-bank/contracts/security-and-platform.md:35-55`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md:22-24`
- `doc/EndpointMap.md:599-609`
- `.memory-bank/runbooks/moderation-case-access.md:89`

Что не сходится / риск:
- Security contract разрешает любому admin искать и читать retained `glade`, `whisper`, `district`, `congress` content через `/admin/chat-search`.
- Для `legal_request` явно указано, что super-admin elevation не требуется.
- Moderator broad browsing запрещен, но admin broad search по приватным whisper/congress данным становится очень широкой capability.

Почему это важно:
- Это privacy-sensitive решение уровня продукта/операций, а не только технический scope.
- Документы называют это closed/resolved, но не видно отдельного ADR/policy decision с threat model, data protection rationale и production controls.

Рекомендация:
- Вынести admin chat search/read в отдельный ADR или policy spec.
- Минимум уточнить: какие admin роли имеют право на whisper/congress search, нужен ли super_admin/legal role для `legal_request`, как проходит approval и post-review.

### MEDIUM-08: Requirements REQ-020 устарел относительно закрытой notification matrix

Refs:
- `.memory-bank/requirements.md:35-37`
- `.memory-bank/spec-backlog.md:35-38`
- `.memory-bank/features/FT-015-telegram-notifications.md:23-30`
- `.memory-bank/contracts/security-and-platform.md:175-191`
- `doc/EndpointMap.md:734-740`

Что не сходится:
- REQ-020 говорит: exact notification list left as an open detailed spec item.
- Spec backlog, FT-015, security contract и EndpointMap говорят, что matrix закрыта для MVP.

Почему это важно:
- RTM/source-of-truth слой содержит obsolete wording.
- Новые агенты могут снова считать notification matrix открытым blocker или, наоборот, не понять, что открытой осталась delivery implementation.

Рекомендация:
- Обновить REQ-020: matrix closed, outbound delivery implementation remains separate runtime scope.

### MEDIUM-09: MBB/status taxonomy не отражает реальный maturity level спецификаций

Refs:
- `.memory-bank/requirements.md:11-14`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md:1-4`
- `.memory-bank/features/FT-016-realtime-sse.md:1-4`
- `.memory-bank/tasks/backlog.md:14-21`
- `.memory-bank/architecture/codebase-baseline.md:27-48`

Что не сходится:
- Все FT docs остаются `status: draft`, хотя backlog говорит, что все feature tasks done.
- Requirements lifecycle поддерживает только `planned|implemented|verified`, чего недостаточно для текущего проекта, где есть contract helpers, pure domain tests, injected render models, no-runtime adapters и partial endpoints.

Почему это важно:
- Документы не позволяют быстро понять, что является approved product spec, что является draft intent, а что verified runtime behavior.

Рекомендация:
- Добавить maturity taxonomy: `spec_draft`, `spec_approved`, `contract_implemented`, `runtime_integrated`, `e2e_verified`, `production_ready`.
- Либо явно указать в backlog, что scheduler `done` не означает feature done.

### MEDIUM-10: EndpointMap выглядит как API contract, но часть endpoint groups фактически skeleton/open и не имеет DTO schemas

Refs:
- `doc/EndpointMap.md:3-5`
- `doc/EndpointMap.md:52-55`
- `doc/EndpointMap.md:734-741`
- `.memory-bank/contracts/api-contract.md:53-61`
- `.memory-bank/spec-backlog.md:21-28`

Что не сходится:
- EndpointMap фиксирует route map, DTO names and events, но сам говорит, что exact DTO fields должны быть раскрыты в detailed specs.
- Detailed DTO schemas still open.
- Backlog says all tasks done and no blockers.

Почему это важно:
- EndpointMap нельзя использовать как достаточный contract для runtime endpoint implementation.
- Для endpoint задач нужен отдельный ready gate на DTO schema/redaction/error details.

Рекомендация:
- Пометить EndpointMap как `route skeleton`, а не `complete API contract`.
- Добавить DTO schema backlog with owner per FT and mark runtime endpoint tasks blocked until schemas exist.

### MEDIUM-11: Production readiness claims конфликтуют с Telegram WebView cookie evidence risk

Refs:
- `.memory-bank/tasks/backlog.md:37-42`
- `.memory-bank/tasks/backlog-w0.md:7-10`
- `.memory-bank/adrs/ADR-004-telegram-webview-session.md:36-42`
- `.memory-bank/contracts/security-and-platform.md:11-23`

Что не сходится:
- Backlog говорит, что production Telegram WebView cookie round-trip evidence является residual deployment-readiness risk, not scheduler blocker.
- ADR-004 говорит, что deployment/runbook work must include a cookie round-trip check before considering Telegram auth production-ready.

Почему это важно:
- Для implementation scheduler это может быть не blocker, но для production readiness это hard blocker.
- В текущем backlog это смешано и может быть прочитано как несущественный остаточный риск.

Рекомендация:
- Завести отдельный `production_readiness_blockers.md` или явную секцию backlog: `not blocking implementation, blocking production`.

### LOW-12: Architecture open decisions частично закрыты, но остаются в таблице open decisions

Refs:
- `doc/ARCHITECTURE.md:363-377`
- `.memory-bank/adrs/ADR-004-telegram-webview-session.md:13-23`
- `.memory-bank/adrs/ADR-005-map-provider.md:13-24`
- `.memory-bank/contracts/security-and-platform.md:175-191`

Что не сходится:
- `doc/ARCHITECTURE.md` section 15 называется Open Architecture Decisions.
- Внутри есть решения, которые уже имеют accepted ADR или closed MVP matrix: Telegram notification matrix, Telegram WebView cookie feasibility default, map provider.

Почему это важно:
- Таблица смешивает truly open decisions, closed decisions and deployment risks.

Рекомендация:
- Разделить section 15 на `Open`, `Closed for MVP`, `Deployment-readiness risks`.

## Сводка по severity

CRITICAL:
- CRITICAL-01: backlog done=59 противоречит baseline с unimplemented runtime capability.
- CRITICAL-02: FT-015 outbound dispatch marked done, но outbound delivery deferred.

HIGH:
- HIGH-03: congress access family members vs elders only.
- HIGH-04: REQ-016 verified без runtime/API/UI/auth/realtime completion.
- HIGH-05: open spec gaps при blockers=0.
- HIGH-06: implementation plans противоречат done task scope.
- HIGH-07: broad admin chat search/read privacy decision overbroad for MVP without ADR/policy.

MEDIUM:
- MEDIUM-08: REQ-020 obsolete wording.
- MEDIUM-09: status taxonomy too coarse for partial implementation reality.
- MEDIUM-10: EndpointMap is route skeleton, not complete DTO/API contract.
- MEDIUM-11: production readiness blocker for Telegram WebView cookie evidence is under-scoped.

LOW:
- LOW-12: Architecture open decisions table contains closed/deployment-risk decisions.

## Recommended fix order

1. Correct scheduler/backlog truthfulness first: define what `done` means and split non-runtime foundations from runtime/product readiness.
2. Fix FT-015 status immediately: create real outbound delivery task or rename current task/scope.
3. Resolve congress access decision and sync PRD, architecture, REQ, FT, EndpointMap, contracts and tests.
4. Convert open spec gaps into explicit blockers by scope: implementation, runtime integration, production readiness.
5. Update requirements lifecycle and feature status taxonomy so future agents cannot confuse contract tests with production-ready behavior.

# Review 07: качество и объективность тестов

Дата: 2026-04-29

Фокус: моки против реальной интеграции, негативные тесты, поведенческие проверки, ложная уверенность, flaky-допущения, coverage gaps.

## Контекст

- Проект использует Node `node:test`; в `package.json` нет Playwright, jsdom, supertest, pg-клиента или браузерного runtime dependency для тестов (`package.json:17`, `package.json:19-21`).
- Harness называет слои `integration` как `endpoint, persistence and cross-boundary contracts`, а `e2e` как `critical user and admin flows` (`tests/harness/layers.mjs:9-16`). По факту многие файлы импортируют `dist/.../index.js` напрямую и тестируют чистые функции/рендер-модели.
- Specs требуют integration tests для endpoint contracts, geo rules, idempotency, access control и e2e для критических пользовательских flows (`.memory-bank/testing/index.md:10-16`, `.memory-bank/testing/index.md:24-36`).

## Findings

### HIGH: `e2e` тесты не являются настоящими end-to-end тестами

Файлы: `tests/e2e/onboarding/onboarding-flow.test.mjs:6-8`, `tests/e2e/onboarding/onboarding-flow.test.mjs:9-37`, `tests/e2e/map/map-ui.test.mjs:6-8`, `tests/e2e/map/map-ui.test.mjs:19-47`, `package.json:10`, `package.json:19-21`, `tests/harness/layers.mjs:13-16`

Что не так:
- `e2e` слой напрямую импортирует собранный frontend module из `dist` и вызывает render/state helpers.
- Нет браузера, DOM, Telegram WebView, routing, реального HTTP backend, cookie round-trip, SSE connection или map runtime.
- Название `e2e` и описание harness создают ложную уверенность, что проверены критические пользовательские flows.

Почему это важно:
- Например, onboarding test проверяет `createOnboardingFlowState()` и `renderOnboardingHtml()`, но не доказывает, что пользователь реально проходит Telegram auth, получает cookie, выполняет profile/geo/status requests и попадает на карту в одном runtime flow.
- Map test проверяет HTML string и отсутствие `verified_location` в state/string, но не проверяет реальный browser rendering, hydration, CSS layout, MapLibre behavior или network leakage.

Что улучшить:
- Переименовать текущий слой в `ui-contract`/`render-smoke` или добавить настоящий Playwright e2e smoke для 2-3 критических flows.
- Минимальный e2e: onboarding happy path + denied geo path + map-first screen через реальный HTTP test server и browser context с cookie.

### HIGH: `integration` часто не интегрирует реальные boundary layers

Файлы: `tests/integration/auth-session.test.mjs:7-8`, `tests/integration/auth-session.test.mjs:23-56`, `tests/integration/telegram-webhook.test.mjs:6-8`, `tests/integration/telegram-webhook.test.mjs:18-40`, `tests/security/chat-search.test.mjs:13-28`, `tests/security/chat-search.test.mjs:98-145`, `tests/admin/admin-geo-and-roles.test.mjs:402-416`

Что не так:
- Integration tests вызывают handler/application functions напрямую и подставляют dependencies вручную.
- Сессии, deduplicator, repositories и audit commits часто in-memory или callback-based.
- Нет проверки реального HTTP router/middleware/body parser/cookie parsing/CORS/security headers/persistence transaction boundary.

Почему это важно:
- Такие тесты полезны как contract/application tests, но они не ловят ошибки wiring: неправильный route registration, несовпадение header casing в реальном framework, неверный JSON parser, cookie attributes в реальном response, transaction commit order в реальной БД.
- Особенно чувствительны auth, Telegram webhook, admin chat search, moderation grants и SSE.

Что улучшить:
- Оставить текущие тесты, но честно классифицировать их как `contract`/`application`.
- Добавить малый набор HTTP integration tests поверх реального server adapter для auth, webhook, admin chat search, realtime viewport subscription.
- Для security paths проверять audit fail-closed и redaction через реальный presentation adapter, а не только через function return object.

### HIGH: DB confidence частично основан на regex smoke и optional verification

Файлы: `tests/db/migrations.test.mjs:37-153`, `tests/db/migrations.test.mjs:229-248`, `tests/db/verify-db.mjs:21-31`, `package.json:8`, `package.json:17`

Что не так:
- Основной migration test проверяет SQL план регулярными выражениями, а не применяет миграции к PostgreSQL/PostGIS.
- Тест `DB verification smoke checks...` проверяет наличие строк в `verify-db.mjs`, а не выполняет сценарии (`tests/db/migrations.test.mjs:229-248`).
- `db:verify` при отсутствии `DATABASE_URL` или `psql` завершается с кодом `0` как skipped (`tests/db/verify-db.mjs:21-31`). При этом `npm test` не запускает `db:verify` (`package.json:17`).

Почему это важно:
- Regex может пройти при синтаксически неверном SQL, неверном trigger order, несовместимости PostGIS или ошибке runtime privileges.
- CI/local `npm test` может быть зеленым без единого реального DB integration run.

Что улучшить:
- Ввести отдельный обязательный CI job с реальным PostgreSQL/PostGIS для migration up/down и ключевых negative constraints.
- Если это невозможно локально, явно маркировать `db:verify` как optional и не считать `npm test` полным release gate.
- Не проверять `verify-db.mjs` через поиск строк как замену исполнению.

### MEDIUM: много проверок закрепляют implementation shape вместо пользовательского поведения

Файлы: `tests/smoke.test.mjs:9-21`, `tests/db/migrations.test.mjs:9-35`, `tests/db/migrations.test.mjs:37-153`, `tests/e2e/map/map-ui.test.mjs:42-47`, `tests/e2e/onboarding/onboarding-flow.test.mjs:33-36`

Что не так:
- Smoke test проверяет точные строки scripts в `package.json`, включая полный `npm test` command.
- Migration smoke фиксирует конкретные SQL snippets и порядок, что может ломать безопасные refactorings без изменения поведения.
- UI tests часто проверяют CSS class names, `data-testid`, regex по HTML string и internal state fields.

Почему это важно:
- Такие тесты дают value как guardrails, но плохо защищают реальное поведение.
- Они могут мешать рефакторингу и одновременно пропускать regression, если helper продолжает выдавать ожидаемую строку, но runtime flow сломан.

Что улучшить:
- Для behavior-critical paths проверять observable outcome: status code, response DTO, persisted state, visible browser text/role, denied action.
- Для structure guardrails оставить меньше точечных assertions или перенести их в lint/architecture tests.

### MEDIUM: негативные auth/session сценарии неполные относительно gate intent

Файлы: `.memory-bank/testing/feature-gates.md:29`, `tests/integration/auth-session.test.mjs:13-21`, `tests/integration/auth-session.test.mjs:58-84`, `tests/integration/auth-session.test.mjs:86-99`

Что не так:
- Есть happy path Telegram signature validation и один invalid signature/public-safe envelope case.
- Не видно негативных tests для stale `auth_date`, missing `hash`, malformed `user`, replay/too-old session, expired session cookie, wrong cookie format, logout без cookie, resolveAccount failure.

Почему это важно:
- FT-001 gate прямо требует auth negative tests.
- Auth/session является security boundary; один bad-hash case не покрывает реальные failure modes Telegram Mini App auth.

Что улучшить:
- Добавить table-driven negative tests для Telegram initData parser/validator и cookie session extraction.
- Проверить, что все auth errors остаются public-safe и не пишут/возвращают raw initData.

### MEDIUM: realtime/SSE тесты не проверяют настоящий streaming transport

Файлы: `tests/realtime/sse.test.mjs:12-33`, `tests/realtime/sse.test.mjs:35-59`, `tests/realtime/sse.test.mjs:61-84`, `tests/realtime/sse.test.mjs:245-296`, `tests/realtime/sse.test.mjs:298-312`

Что не так:
- Тесты вызывают `handleRealtimeSseRequest()` и проверяют returned `body/events` object.
- Нет реального `EventSource`/HTTP stream, reconnect timing, dropped connection, backpressure, content-type/cache headers, incremental delivery, multi-client behavior.

Почему это важно:
- Спецификация требует SSE reconnect/resync and topic filtering, но runtime issues обычно возникают на транспортном уровне, а не в pure formatter/authorizer.

Что улучшить:
- Добавить один transport-level integration test с реальным HTTP server: open stream, receive event, close, reconnect with `Last-Event-ID`, verify unauthorized topic not delivered.

### MEDIUM: security tests часто используют synthetic repositories и могут пропустить persistence/query bugs

Файлы: `tests/security/chat-search.test.mjs:14-27`, `tests/security/chat-search.test.mjs:30-84`, `tests/security/chat-search.test.mjs:86-96`, `tests/security/chat-search.test.mjs:228-248`, `tests/security/congress-access.test.mjs:49-97`, `tests/security/whisper-access.test.mjs:47-96`

Что не так:
- Chat search/security tests строят records helper-ом и используют in-memory repositories/adapters.
- Это хорошо проверяет redaction policy, но не проверяет реальные SQL filters, indexes, joins, retention windows, hold/deletion flags and audit transaction coupling.

Почему это важно:
- Самые рискованные bugs в admin/moderation search обычно возникают в query layer: лишний join, неверный WHERE, soft-delete bypass, race между audit commit и content return.

Что улучшить:
- Добавить DB-backed integration для admin chat search на минимальном наборе persisted glade/whisper/district/congress messages.
- Проверить negative cases на уровне query: deleted не найден, expired media не раскрывает URL, hold сохраняет доступ, audit failure не возвращает body.

### LOW: fixed timestamps помогают стабильности, но мало проверяют boundary values

Файлы: `tests/integration/auth-session.test.mjs:10-11`, `tests/security/chat-search.test.mjs:9`, `tests/realtime/sse.test.mjs:10`, `tests/db/verify-db.mjs:167-180`

Что не так:
- Тесты в основном используют фиксированный `now`, что хорошо против flakiness.
- Но часть временных правил нуждается в boundary tests: ровно на expiry, на 1 ms до/после, timezone/UTC parsing, future auth_date, old update windows.

Почему это важно:
- В проекте много freshness/expiry rules: auth, location, grants, media TTL, handshake windows, SSE cursor validity.

Что улучшить:
- Для каждого security/time rule добавить 2-3 boundary cases вокруг cutoff.

## Позитивные наблюдения

- Есть много negative tests для domain/application rules: reject/deny/forbidden cases покрываются в moderation, admin, realtime, telegram webhook и contracts.
- Тесты явно проверяют redaction sensitive fields в нескольких местах: auth, webhook, chat search, SSE payload allowlist.
- Использование фиксированного `now` снижает flaky-риск.
- Разделение unit/integration/security/admin/e2e уже есть; проблема скорее в честности названий и глубине runtime integration, а не в полном отсутствии тестов.

## Итог

Текущий набор тестов дает хорошую уверенность в pure contracts, DTO shape, domain rules и redaction helpers. Он дает слабую уверенность в реальной интеграции: HTTP wiring, browser/WebView behavior, PostgreSQL/PostGIS execution, SSE stream transport, persistence-backed security queries. Главный риск - false confidence от слов `integration` и `e2e`, когда фактически проверяются function-level contracts и render strings.

# Bug Findings

Сводка по результатам 10 углубленных ревью проекта. Детальные отчёты сохранены в истории Git.

## Критичные проблемы

1. **Проект пока нельзя считать production-ready, хотя backlog закрыт.**
   В backlog все 59 задач отмечены как `done`, но в коде и спецификациях много частей являются foundation/mock/contract-level, а не полноценным runtime: нет полного HTTP server bootstrap, deployable frontend app, durable delivery, real browser e2e.

2. **Нет настоящего backend server startup для деплоя.**
   `backend/src/index.ts` в основном экспортирует модули, но не поднимает HTTP-сервер с роутингом, middleware, cookies, CORS, healthcheck и lifecycle.

3. **Frontend и frontend-admin не являются полноценными web apps.**
   Сейчас это набор render-функций/adapters и тестируемых HTML-строк. Нет HTML entrypoint, bundler/dev server, root mount, router, реального Telegram WebApp bootstrap.

4. **Частично закрыто 2026-04-29: много важного состояния хранится in-memory.**
   Для sessions, Telegram webhook dedup/high-watermark и outbox event store добавлены минимальные Postgres-shaped stores, factory boundaries и migration shape. In-memory stores оставлены default/test path. Остаток: realtime subscriptions/delivery cursor state и часть idempotency/runtime wiring всё ещё требуют production hardening.

5. **Realtime SSE не является настоящим production live stream.**
   Есть foundation, но delivery/replay не durable, handler похож на finite batch, cursor/resync и topic authorization требуют усиления.

6. **Частично закрыто 2026-04-29: DB/outbox/idempotency контракты сильнее, чем реальная persistence.**
   Durable audit уже был добавлен ранее; теперь outbox получил Postgres-shaped store и недостающие delivery metadata columns. Остаток: same-transaction wiring в product mutations и production worker/pool lifecycle не подключены.

7. **DB migration confidence слабый.**
   Частично закрыто 2026-04-29: `runMigrations` читает `schema_migrations` и пропускает уже примененные `up`-миграции, добавлен production command `db:migrate` и behavioral rerun tests. Остаются более широкие production-readiness пункты вокруг isolated DB/CI/deploy.

## Высокий приоритет

8. **`EndpointMap` описывает больше endpoint-ов, чем реально реализовано presentation handlers.**
   Часть API есть только как contract/domain/application functions. Перед интеграцией frontend/backend нужно сверить каждый endpoint с настоящим handler.

9. **Есть routes/handlers, которых нет или не полностью нет в `EndpointMap`.**
   Примеры из ревью: `/auth/logout`, city disable, report context grants, family invite reject.

10. **Закрыто: Admin chat search обещал `district`, но district-specific operational adapter не был найден.**
     Добавлен slice-owned `district-chat` operational adapter для admin search и case-grant moderation context по паттерну glade/whisper/congress; покрыто focused security tests.

11. **[closed 2026-04-29] Audit часто создается после чтения данных, а не до него.**
    Закрыто минимальным audit-before-content на HTTP route boundary для `/admin/chat-search` и moderation context messages: request валидируется, audit intent коммитится без raw query/hash/content, и только затем вызывается message repository/adapter. Регрессионные тесты проверяют, что repository/adapter не вызываются при отказе audit commit.

12. **Audit/outbox drafts для некоторых admin/moderation действий могут не доходить до durable store.**
    Тесты часто проверяют draft, но не реальное сохранение audit в durable хранилище.

13. **Нет durable `audit_events` table.**
    При текущей privacy-модели audit критичен, но полноценная таблица/репозиторий для audit событий не реализованы как production persistence.

14. **Cookie session с `SameSite=None` требует CSRF/origin defense.** `[closed: foundation-fix 2026-04-29]`
    Добавлен минимальный HTTP origin guard для state-changing cookie-auth requests с конфигурируемым allowlist (`CSRF_ALLOWED_ORIGINS`) и safe error envelope; Telegram webhook secret path сохранен. Production residual: проверить реальный Telegram WebView cookie/origin round-trip и финальную deploy CORS/CSRF политику.

15. **Telegram `initData` можно переиспользовать в пределах TTL для выпуска новых сессий.**
    Нужна стратегия replay protection/session rotation или осознанный acceptance этого риска.

16. **Частично закрыто 2026-04-29: Session store in-memory.**
     Добавлены `auth_sessions` migration shape и `PostgresAuthSessionStore` с durable create/get/revoke boundary. Остаток: production pool wiring, role-change revocation resolver и sliding TTL behavior не подключены.

17. **RBAC доверяет переданному `SessionRbacContext`.**
    Нужен canonical resolver из session/account/roles, иначе тесты могут быть слишком оптимистичны.

18. **Тесты называются e2e, но не являются настоящими browser/WebView e2e.**
    Они импортируют функции и проверяют строки HTML. Это полезно, но не доказывает работу в браузере/Telegram Mini App.

19. **Integration tests часто обходят реальные HTTP/DB границы.**
    Много тестов напрямую вызывает application functions с in-memory dependencies, поэтому production wiring может быть сломан при зеленых тестах.

20. **[closed: foundation-fix 2026-04-29] Нет Docker/CI/deploy pipeline.**
    Добавлены минимальные `Dockerfile`, `docker-compose.yml` для app + PostgreSQL/PostGIS, `.dockerignore`, GitHub Actions CI gates (`npm ci`, lint, typecheck, test) и `doc/DEPLOYMENT.md` с deploy smoke recipe. Production residual: это foundation recipe, не hardened production platform; остаются frontend hosting/WebView smoke и durable stores.

21. **`.env.example` неполный.**
    Нужно явно описать Telegram bot token/secret, session secret, cookie domain, CORS/origin, DB, map/realtime config.

22. **Нет runtime observability.**
    Нужны health/readiness endpoints, structured logs, metrics или хотя бы минимальный operational logging.

## Средний приоритет

23. **Спецификации иногда говорят `verified/done`, хотя реально закрыт только foundation scope.**
    Нужна более честная taxonomy: `contract-ready`, `runtime-ready`, `production-ready`.

24. **Решено. Доступ к конгрессу.**
    Владелец подтвердил [REQ-016](.memory-bank/requirements.md). Конгресс доступен только действующим старейшинам своей семьи.

25. **`REQ-020` и часть notification docs устарели относительно текущего Telegram notification scope.**

26. **`map-presence` стал скрытым shared geo/location пакетом.**
    Его используют многие slices. Это может быть оправдано, но нужно оформить как platform/shared boundary или вернуть ownership.

27. **Chat slices завязались на admin/moderation через operational adapters.**
    Это работает, но создает coupling. Нужно следить, чтобы admin не начал владеть chat domain logic.

28. **Retention/redaction policy дублируется в admin и moderation коде.**
    Риск расхождения правил.

29. **SSE event envelope расходится с частью API/event specs.**
    В ревью отмечены поля вроде `created_at` vs `occurred_at`, extra `topic_key`.

30. **Event payload allowlist может быть недостаточно глубокой для nested объектов.**
    Некоторые проверки рекурсивные, но realtime review нашел риск shallow allowlist в event contract path.

31. **MapLibre не интегрирован как реальная карта.**
    Сейчас UI рендерит markers как HTML buttons без позиционирования по lat/lon на реальной карте.

32. **Frontend root не экспортирует/не собирает часть feature UI.**
    Есть реализованные feature modules, но нет полноценного shell/router, который их показывает.

33. **Admin search audit слишком общий.**
    Сейчас один search audit event покрывает query и content view. Для расследований может понадобиться отдельный audit на просмотр конкретного контекста.

34. **`compliance_export` grant существует в DB/spec surface, но почти не ограничен.**
    Если это не MVP, лучше убрать или явно заблокировать.

35. **Нет lockfile.**
    `npm audit --omit=dev` без lockfile бесполезен/падает; воспроизводимость зависимостей слабая.

## Низкий приоритет / cleanup

36. **Много `.tasks` и `.protocols` попало в git.**
    Это полезно для traceability, но репозиторий стал шумным. Возможно, часть operational artifacts лучше архивировать или исключить.

37. **Windows line-ending warnings.**
    Git предупреждает, что LF будет заменен на CRLF. Нужен `.gitattributes`, чтобы закрепить UTF-8/LF для code/docs.

38. **Некоторые тесты закрепляют implementation shape вместо поведения.**
    Например smoke-тесты по exports и string snippets. Это не плохо, но не должно считаться полноценной behavioral гарантиеи.

39. **Мало boundary tests вокруг expiry/freshness.**
    Есть fixed timestamps, но нужны edge cases около TTL границ.

40. **Документы и планы местами шире фактической реализации.**
    Это создает ощущение `done`, хотя часть пунктов была intentionally deferred.

## Практический вывод

Проект сейчас выглядит как **очень широкий MVP foundation/prototype с сильной contract и domain-test базой**, но не как deploy-ready production app.

Перед staging нужно минимум:

1. Сделать настоящий backend HTTP server bootstrap.
2. Сделать deployable frontend/admin apps с root mount и routing.
3. Подключить production wiring для уже добавленных durable boundaries: sessions, audit, outbox и webhook dedup; отдельно усилить realtime subscriptions/delivery state.
4. Сверить `EndpointMap` с фактическими handlers.
5. Добавить real browser/Telegram Mini App smoke tests.
6. Добавить Docker/CI/env/healthcheck/migration command.

## Детальные отчеты

- [review-01-spec-consistency](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-01-spec-consistency.md)
- [review-02-architecture-boundaries](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-02-architecture-boundaries.md)
- [review-03-security-auth-rbac](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-03-security-auth-rbac.md)
- [review-04-data-persistence](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-04-data-persistence.md)
- [review-05-api-contracts](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-05-api-contracts.md)
- [review-06-frontend-runtime](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-06-frontend-runtime.md)
- [review-07-tests-quality](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-07-tests-quality.md)
- [review-08-realtime-events](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-08-realtime-events.md)
- [review-09-admin-moderation](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-09-admin-moderation.md)
- [review-10-production-readiness](https://github.com/nicelight/Synaps-26/blob/55f1dc184e96316036cef33a49a3db7920ffbd41/.tasks/PROJECT-REVIEW/review-10-production-readiness.md)

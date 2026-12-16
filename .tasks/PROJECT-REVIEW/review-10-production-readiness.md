# Review 10: Production / Deploy Readiness

Дата: 2026-04-29

Scope: package scripts, build artifacts, server bootstrap, env docs, Docker/CI, observability, runbooks, performance, dependency risks, overengineering/kostyls.

Вердикт: проект не готов к production/deploy. Текущий код выглядит как contract/library skeleton с тестами и миграционными SQL, но без запускаемого backend/frontend runtime.

## Findings

### CRITICAL: Нет server bootstrap и запускаемого backend process

Refs: `package.json:6-18`, `backend/src/index.ts:1-44`, `doc/ARCHITECTURE.md:62-68`, `.memory-bank/architecture/codebase-baseline.md:30`, `.memory-bank/architecture/codebase-baseline.md:78`

Проблема: `package.json` имеет `build`, `lint`, `test`, `db:verify`, но не имеет `start`, `serve`, `dev`, `migrate`, `worker` или аналогичного production entrypoint. `backend/src/index.ts` только re-export'ит модули и метаданные, не создает HTTP server, не слушает порт, не подключает router и не открывает PostgreSQL connection pool. Поиск по коду не нашел `listen(`, `createServer`, `express`, `fastify` или похожий bootstrap.

Риск: приложение нельзя задеплоить как backend API из текущего репозитория. Endpoints из спецификаций существуют как route/controller contracts, но не как работающий HTTP service.

### CRITICAL: Frontend/Admin не имеют deployable app/runtime bundle

Refs: `frontend/src/index.ts:1-19`, `frontend-admin/src/index.ts:1-13`, `tsconfig.json:7-15`, `.memory-bank/architecture/codebase-baseline.md:78`

Проблема: frontend и admin экспортируют shell metadata/render-model contracts, но нет Vite/Next/React runtime, HTML entry, static asset build, routing, hosting config или browser app bootstrap. `tsconfig` собирает `.ts` в `dist`, но это Node-style TypeScript output, не web bundle.

Риск: Telegram Mini App и Web Admin невозможно отдать пользователю как production UI без отдельного приложения/сборщика/хостинга.

### CRITICAL: Нет Docker/deploy/CI pipeline

Refs: `package.json:6-18`, `.gitignore:1-7`

Проблема: в проекте не найдены `Dockerfile`, `docker-compose*.yml`, `.github/workflows/*`, другие YAML CI/deploy файлы или deploy-документация. Пакетные scripts не покрывают production install/build/start flow.

Риск: нет воспроизводимого окружения, automated gates и deployment contract. Любой deploy будет ручным и незафиксированным.

### HIGH: Env documentation неполная для заявленных runtime capabilities

Refs: `.env.example:1-8`, `backend/src/platform/config/database.ts:5-23`, `backend/src/platform/config/telegram.ts:1-8`, `.memory-bank/contracts/security-and-platform.md:18-23`, `.memory-bank/contracts/security-and-platform.md:175-195`, `.memory-bank/architecture/codebase-baseline.md:75`

Проблема: `.env.example` документирует только `NODE_ENV`, PostgreSQL host/user/password/db и `DATABASE_URL`. Но код и спецификации требуют минимум Telegram webhook secret, bot token/protected secret config, session/cookie settings, map provider/style URL, public URLs/CORS/cookie domain, port/host, deployment mode. `parseTelegramWebhookConfig` читает `TELEGRAM_WEBHOOK_SECRET`, но в `.env.example` его нет.

Риск: production secrets/config будут додумываться вручную. Особенно опасны Telegram auth/session cookies и webhook secrets, потому что их неправильная настройка ломает auth или открывает webhook abuse.

### HIGH: Runtime state часто in-memory, не production durable

Refs: `backend/src/platform/auth/session-store.ts:27`, `backend/src/platform/outbox/outbox-event-store.ts:26`, `backend/src/platform/realtime-sse/index.ts:193`, `backend/src/platform/realtime-sse/index.ts:277`, `backend/src/slices/telegram-notifications/presentation/webhook.ts:49`, `backend/src/slices/telegram-notifications/presentation/webhook.ts:94`, `.memory-bank/architecture/codebase-baseline.md:42`, `.memory-bank/architecture/codebase-baseline.md:46`

Проблема: в коде много `createInMemory*` stores для sessions, idempotency, outbox/realtime events, Telegram update deduplication, admin search repositories. Для webhook dedupe есть default singleton in-memory deduplicator. Часть SQL tables есть, но production wiring к PostgreSQL repositories/transactions отсутствует.

Риск: после рестарта теряются sessions, dedupe state, realtime events, idempotency state и outbox state. В нескольких инстансах состояние расходится. Это не production-safe.

### HIGH: DB migration tooling есть как test verifier, но нет operational migration command

Refs: `backend/src/db/migrator.ts:27-61`, `tests/db/verify-db.mjs:21-31`, `tests/db/verify-db.mjs:34-38`, `tests/db/verify-db.mjs:212-218`, `package.json:8`

Проблема: `runMigrations` существует как библиотечная функция, а `db:verify` строит большой smoke SQL, делает up/seed/down и пишет test artifact. Нет production-safe команды `db:migrate`, нет ledger-aware skip/apply flow для реальной базы, нет separate seed command, нет rollback policy/runbook.

Риск: нельзя безопасно обновлять production DB. `db:verify` не является deploy migration tool, потому что он прогоняет down и smoke inserts.

### HIGH: Observability только частично задана в DTO, runtime observability отсутствует

Refs: `doc/ARCHITECTURE.md:339-350`, `backend/src/platform/metadata.ts:12`, `backend/src/slices/telegram-notifications/presentation/webhook.ts:139-149`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:248`, `.memory-bank/testing/index.md:38-43`

Проблема: `trace_id` есть в error envelopes, а `telemetry` упомянут как platform capability, но нет logger, metrics, health/readiness endpoints, request logging policy, audit/log sink wiring, alerting, SLO/SLA, sensitive-log tests для runtime server. Поиск не нашел `logger`, `metrics`, `health`, `ready`, `liveness` как полноценные runtime endpoints.

Риск: в production нельзя понять, жив ли сервис, почему растут ошибки, где correlation logs, сколько SSE clients/DB failures/webhook failures, и нет guardrail от случайного логирования чувствительных данных на уровне server middleware.

### HIGH: Operational runbooks покрывают только часть high-risk эксплуатации

Refs: `.memory-bank/runbooks/index.md:7-10`, `.memory-bank/runbooks/secret-rotation.md:15-20`, `.memory-bank/runbooks/moderation-case-access.md:91-98`, `.memory-bank/contracts/security-and-platform.md:87-100`

Проблема: есть runbooks для moderation case access и secret rotation, но индекс прямо говорит, что нужны runbooks для retention/deletion, incident response и location privacy audits. Нет runbook для deploy/rollback, DB migration, backup/restore, PostGIS extension management, Telegram webhook setup, session compromise, SSE degradation, map provider outage.

Риск: эксплуатация sensitive geo/social продукта без процедур будет небезопасной и трудно восстановимой после инцидентов.

### MEDIUM: Build artifacts есть, но не являются release artifacts

Refs: `tsconfig.json:7-15`, `.gitignore:5`, `.memory-bank/architecture/codebase-baseline.md:24`, `.memory-bank/architecture/codebase-baseline.md:116`, `package.json:7`

Проблема: `dist/` присутствует как generated output и игнорируется git. `build` делает TypeScript compile/declaration/sourceMap, но нет package artifact, asset bundle, sourcemap policy, version stamping, SBOM, checksums или release packaging.

Риск: даже успешный `npm run build` не дает понятного deployable artifact. Source maps могут попасть в runtime образ, если deploy будет собран вручную.

### MEDIUM: Dependency supply-chain hygiene слабая из-за отсутствия lockfile

Refs: `package.json:19-23`

Evidence: `npm ls --depth=0` показал только `typescript@5.9.3`, хотя `package.json` допускает `^5.6.3`. `npm audit --omit=dev` не запустился: `ENOLOCK`, нужен lockfile.

Проблема: нет `package-lock.json`/другого lockfile. Сейчас зависимость одна и dev-only, но без lockfile нельзя воспроизводимо ставить зависимости и нельзя выполнить npm audit.

Риск: CI/deploy будут получать разные версии в разные дни. Security audit не работает штатно.

### MEDIUM: Performance/readiness для realtime, geo и chat search не доказана на production профиле

Refs: `doc/ARCHITECTURE.md:195-210`, `doc/ARCHITECTURE.md:339-348`, `backend/src/platform/realtime-sse/index.ts:193-209`, `.memory-bank/architecture/codebase-baseline.md:42`, `.memory-bank/architecture/codebase-baseline.md:108`

Проблема: есть контрактные и node:test проверки, но нет load/perf tests, backpressure policy, SSE connection limits, DB query/index validation under load, PostGIS query performance plan, admin chat search index strategy. Realtime event store in-memory сортирует массив при append; это нормально для tests, но не production model.

Риск: даже после bootstrap можно быстро упереться в CPU/memory/DB на map/realtime/chat search сценариях.

### MEDIUM: Тестовый harness хороший для контрактов, но не проверяет deploy path

Refs: `.memory-bank/testing/index.md:54-63`, `package.json:7-17`, `tests/lint.mjs:6-14`

Проблема: `npm test` покрывает build + harness + unit/integration/security/admin/e2e smoke, но нет проверки `npm ci`, production install, server start, migrations against clean DB as deployment step, Docker image build, frontend hosted smoke, healthcheck, env validation failure modes. `tests/lint.mjs` требует базовые scripts, но не требует `start`, `db:migrate`, Docker/CI или lockfile.

Риск: можно иметь зеленые тесты и при этом не иметь deployable продукта.

### LOW: Есть признаки contract-first overengineering относительно текущей deploy maturity

Refs: `doc/ARCHITECTURE.md:21-47`, `backend/src/index.ts:11-23`, `.memory-bank/architecture/codebase-baseline.md:27-48`, `.memory-bank/contracts/security-and-platform.md:127-170`

Проблема: много slice contracts, event payload specs, outbox/SSE contracts и in-memory adapters, но нет минимального vertical runtime path: HTTP server -> auth/session -> DB repositories -> migration command -> frontend shell. Это не плохая архитектура сама по себе, но сейчас баланс смещен в сторону спецификаций и контрактов без production bootstrap.

Риск: дальнейшие задачи могут продолжить добавлять contracts без приближения к deployable MVP. Нужно выделить отдельный production foundation slice/task wave.

## Что уже хорошо

- `package.json` имеет базовые gates: `build`, `lint`, `typecheck`, `test`, layer-specific tests.
- `tsconfig.json` strict и генерирует declarations/source maps.
- Спеки явно запрещают Redis/microservices/queues для MVP, что снижает риск premature infrastructure.
- Security/privacy contracts хорошо описывают auth, cookies, forbidden payload fields, moderation access и retention defaults.
- Есть DB migrations и real DB verification script, но он пока test-only.

## Минимальный production-readiness next step

1. Добавить deployable backend bootstrap: HTTP server, route registration, `PORT/HOST`, health/readiness, graceful shutdown, DB pool, env validation.
2. Добавить production DB migration command отдельно от `db:verify`.
3. Добавить frontend/admin app bootstrap и web build target или явно признать их отдельными packages.
4. Добавить `.env.example` для всех required runtime vars без секретных значений.
5. Добавить lockfile, CI gates и Dockerfile/docker-compose для reproducible local/prod-like run.
6. Перевести critical in-memory stores на PostgreSQL-backed runtime adapters или явно запретить production start с in-memory adapters.

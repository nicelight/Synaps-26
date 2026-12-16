# Deployment

Рецепт локального запуска включает контейнеры Node.js и PostgreSQL/PostGIS. База доступна приложению по адресу `postgres:5432` внутри сети Compose. Порт базы на хосте остаётся свободен для уже запущенного PostgreSQL, а backend доступен по `127.0.0.1:3000`.

## Local Docker Smoke

1. Build images:
   `docker compose build`
2. Start PostgreSQL/PostGIS:
   `docker compose up -d postgres`
3. Run migrations after the database is healthy:
   `docker compose run --rm app node scripts/db-migrate.mjs`
4. Start the app:
   `docker compose up -d app`
5. Check health:
   `curl http://localhost:3000/health`

## Configuration

- `.env.example` documents expected runtime variables.
- `docker-compose.yml` uses local-only placeholder values; replace them through environment management before staging/production.
- Do not commit `.env` or real Telegram/session/database secrets.
- `DATABASE_URL` must point to PostgreSQL/PostGIS before running migrations.

## CI

GitHub Actions workflow `.github/workflows/ci.yml` runs:

- `npm ci`
- `npm run lint`
- `npm run typecheck`
- `npm test`

## Residual Production Work

- Compose is a deployment recipe, not a hardened production platform.
- Frontend runtime hosting and real browser/WebView smoke checks remain separate follow-up work.
- Durable replacements for in-memory runtime stores remain required before multi-instance production use.

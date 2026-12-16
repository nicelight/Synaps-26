# Synaps

Telegram Mini App для общения с людьми поблизости. Социальный MVP включает карту, статусы, локальные чаты, дружбу, семьи и администрирование.

## Локальная разработка

Нужен Node.js 20 или новее. Выполняйте команды из корня репозитория.

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

Запуск backend с PostgreSQL/PostGIS и проверка `/health` описаны в [инструкции по развёртыванию](doc/DEPLOYMENT.md). Для запуска внутри Telegram понадобятся настройки приложения и бота.

## Документация

- [Действующие правила и контракты](.memory-bank/spec-index.md).
- [Что входит в MVP](doc/BRIEF.md).
- [План развития игры](Brief_futured_V2.md).
- [Геймдизайн из Synaps 25](doc/game-design/README.md).

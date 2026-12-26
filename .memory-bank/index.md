---
description: Путеводитель по геймдизайну, требованиям и разработке Synaps.
status: active
---
# Synaps · Memory Bank

## Игровой мир

- [Геймдизайн](gdd/index.md) — замысел Synaps, игровые циклы и правила мира.
- [Общение и сотрудничество](gdd/social/index.md) — путь от первого сообщения до совместной добычи.
- [Глоссарий](glossary.md) — значения игровых и технических терминов.

## Версия продукта

- [PRD](prd.md) — черновик требований к социальному MVP.
- [Продукт](product.md) — аудитория, ключевой сценарий и границы версии.
- [Требования](requirements.md) — связи между требованиями, эпиками и проверками.
- [Эпики](epics/index.md) — группы пользовательских сценариев.
- [Реестр спецификаций](spec-index.md) — где искать правила для конкретного изменения.

## Архитектура и разработка

- [Архитектура](architecture/index.md) — [границы ответственности](architecture/slice-boundaries.md), [текущее состояние кода](architecture/codebase-baseline.md) и [принятые решения](adrs/index.md).
- [Инварианты](invariants.md) — общие для проекта гарантии и ограничения.
- [Контракты](contracts/index.md) — [API](contracts/api-contract.md), [изменение данных](contracts/mutation-contract.md), [модель данных](contracts/data-model-contract.md), [безопасность и доступ](contracts/security-and-platform.md).
- [Модели состояний](states/index.md) — жизненные циклы и переходы.
- [Тестирование](testing/index.md) — стратегия и [критерии готовности](testing/feature-gates.md).
- [Руководства](guides/index.md) и [эксплуатация](runbooks/index.md) — практические инструкции.

## Работа с DevRails

- [Правила Memory Bank](mbb/index.md) и [конституция проекта](constitution.md) — как вести документацию и принимать решения.
- [Навыки](skills/index.md) и [прежние команды](commands/index.md) — текущий реестр и справочные материалы.
- [Автономная работа](workflows/autonomy-policy.md), [порядок выполнения задач](workflows/execute-loop.md) и [синхронизация](workflows/mb-sync.md).
- [История изменений](changelog.md) — записи о развитии Memory Bank.

## Эпики MVP

- [EP-001 Foundation Map Presence](epics/EP-001-foundation-map-presence.md): onboarding, map presence, statuses and geo objects.
- [EP-002 Local Communication](epics/EP-002-local-communication.md): glade chat, whisper and district chat.
- [EP-003 Social Graph](epics/EP-003-social-graph.md): friendship.
- [EP-004 Families Governance](epics/EP-004-families-governance.md): families, elders, votes and congress.
- [EP-005 Operations Realtime Extensions](epics/EP-005-operations-realtime-extensions.md): safety, admin, mini-game foundation, notifications and SSE.

## Другие материалы в репозитории

Эти ссылки ведут за пределы хранилища Obsidian. Их можно открыть в IDE или в веб-интерфейсе репозитория.

- [Архитектура MVP](../doc/ARCHITECTURE.md), [бриф](../doc/BRIEF.md), [карта API](../doc/EndpointMap.md) и [развёртывание](../doc/DEPLOYMENT.md).
- [Геймдизайн Synaps 25](../doc/game-design/README.md) — материалы из ветки `archive/synaps-25`.
- [Инструкции для агентов](../AGENTS.md) и [история первоначального разбора PRD](../.protocols/PRD-BOOTSTRAP/decision-log.md).

---
description: Главная карта знаний проекта (table of contents) для агентов.
status: active
---
# Memory Bank Index

## Навигация

- [.memory-bank/mbb/index.md](mbb/index.md): Правила ведения Memory Bank (MBB).
- [.memory-bank/product.md](product.md): Продукт (C4 L1).
- [.memory-bank/requirements.md](requirements.md): Требования + RTM.
- [.memory-bank/spec-backlog.md](spec-backlog.md): Backlog недостающих спецификаций перед task generation.
- [.memory-bank/epics/index.md](epics/index.md): Эпики (C4 L2).
- [.memory-bank/features/index.md](features/index.md): Фичи (C4 L3).
- [.memory-bank/tasks/backlog.md](tasks/backlog.md): Backlog router, scheduler status and ready queue.
- [.memory-bank/tasks/backlog-w0.md](tasks/backlog-w0.md): W0 foundation/prerequisite task cards.
- [.memory-bank/tasks/backlog-w1.md](tasks/backlog-w1.md): W1 account/onboarding, map, status and geo task cards.
- [.memory-bank/tasks/backlog-w2.md](tasks/backlog-w2.md): W2 chat, friendship, family and congress task cards.
- [.memory-bank/tasks/backlog-w3.md](tasks/backlog-w3.md): W3 moderation, admin, mini-game, Telegram notification and realtime task cards.
- [.memory-bank/tasks/plans/index.md](tasks/plans/index.md): Router for feature implementation plans `IMPL-FT-001` through `IMPL-FT-016`.

- [.memory-bank/spec-index.md](spec-index.md): Реестр normative docs и маршрутизация по source-of-truth.
- [.memory-bank/glossary.md](glossary.md): Общий словарь терминов и доменных значений.
- [.memory-bank/invariants.md](invariants.md): Глобальные MUST/NEVER правила.
- [.memory-bank/architecture/](architecture/): Duo + boundaries (WHAT/WHY).
- [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md): canonical architecture source for contours, slices, layers and shared-boundary rules.
- [.memory-bank/architecture/slice-boundaries.md](architecture/slice-boundaries.md): MVP slice ownership and dependency order.
- [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): Текущий as-is baseline реализации после `/map-codebase`.
- [.memory-bank/guides/](guides/): Valid HOW docs для использования, запуска и troubleshooting.
- [.memory-bank/adrs/](adrs/): ADR решения.

- [doc/PRD.md](../doc/PRD.md): Рабочий PRD MVP.
- [doc/BRIEF.md](../doc/BRIEF.md): Повествовательный brief MVP.
- [doc/GLOSSARY.md](../doc/GLOSSARY.md): Полный MVP-глоссарий.
- [doc/EndpointMap.md](../doc/EndpointMap.md): MVP v0 API/DTO/event skeleton.
- [doc/DEPLOYMENT.md](../doc/DEPLOYMENT.md): minimal Docker/Compose deploy smoke recipe and CI gates.
- [Геймдизайн из Synaps 25](../doc/game-design/README.md) дополняет планы после MVP. Полные исходники сохранены в Git-ветке `archive/synaps-25`.
- [.protocols/PRD-BOOTSTRAP/plan.md](../.protocols/PRD-BOOTSTRAP/plan.md): План текущего PRD bootstrap.
- [.protocols/PRD-BOOTSTRAP/decision-log.md](../.protocols/PRD-BOOTSTRAP/decision-log.md): Decisions, assumptions and open questions.

- [.memory-bank/contracts/](contracts/): Контракты и boundary specs (prefer when present).
- [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md): security/platform contract for auth, privacy, RBAC, retention, idempotency, outbox/SSE and errors.
- [.memory-bank/contracts/api-contract.md](contracts/api-contract.md): API/DTO/error/validation rules.
- [.memory-bank/contracts/mutation-contract.md](contracts/mutation-contract.md): mutation idempotency and outbox rules.
- [.memory-bank/contracts/data-model-contract.md](contracts/data-model-contract.md): persistence ownership and cross-slice data boundaries.
- [.memory-bank/states/](states/): Lifecycle/state rules (prefer when present).
- [.memory-bank/runbooks/](runbooks/): Runbooks и operational procedures.
- [.memory-bank/testing/index.md](testing/index.md): Testing strategy.
- [.memory-bank/testing/feature-gates.md](testing/feature-gates.md): Minimum gates per feature.
- [.memory-bank/skills/index.md](skills/index.md): Skill registry.
- [.memory-bank/commands/index.md](commands/index.md): Command router for `/prd`, `/review`, `/prd-to-tasks`, `/execute` and related workflows.
- [.memory-bank/workflows/autonomy-policy.md](workflows/autonomy-policy.md): Guardrails and terminal states for unattended autonomous runs.
- [.memory-bank/workflows/execute-loop.md](workflows/execute-loop.md): Execution loop and dependency rules for TASK work.
- [.memory-bank/workflows/mb-sync.md](workflows/mb-sync.md): Memory Bank synchronization workflow.
- [.memory-bank/changelog.md](changelog.md): Durable Memory Bank change history.

## Current MVP Epics
- [EP-001 Foundation Map Presence](epics/EP-001-foundation-map-presence.md): onboarding, map presence, statuses and geo objects.
- [EP-002 Local Communication](epics/EP-002-local-communication.md): glade chat, whisper and district chat.
- [EP-003 Social Graph](epics/EP-003-social-graph.md): friendship.
- [EP-004 Families Governance](epics/EP-004-families-governance.md): families, elders, votes and congress.
- [EP-005 Operations Realtime Extensions](epics/EP-005-operations-realtime-extensions.md): safety, admin, mini-game foundation, notifications and SSE.

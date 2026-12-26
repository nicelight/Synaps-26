---
description: Реестр normative docs и маршрутизация по source-of-truth документам.
status: active
owner: architecture
last_updated: 2026-12-26
source_of_truth:
  - .memory-bank/spec-index.md
  - .memory-bank/gdd/index.md
  - .memory-bank/prd.md
  - doc/BRIEF.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
  - doc/ARCHITECTURE.md
---
# Spec Index

## Purpose
- Используй этот файл как роутер по явным normative docs.
- Если раздел не нужен проекту, оставь ссылку-плейсхолдер или отметь `not used`.

## Геймдизайн и объём версии

Перед изменением игрового поведения найди механику в [GDD Synaps](gdd/index.md) и сопоставь её с [PRD](prd.md) и [требованием версии](requirements.md). GDD определяет замысел. Состав версии задаёт PRD, проверяемое поведение уточняют требования и спецификации. При расхождении в выбранном сценарии сначала согласуй и обнови его описание для версии.

## Global
- [.memory-bank/glossary.md](glossary.md): Термины и agreed vocabulary.
- [.memory-bank/invariants.md](invariants.md): Глобальные MUST/NEVER правила.
- [.memory-bank/product.md](product.md): Product brief L1.
- [.memory-bank/requirements.md](requirements.md): REQ list and RTM.
- [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md): canonical architecture source for contours, slices, layers and shared-boundary rules.
- [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): descriptive as-is implementation baseline; use for brownfield context, not product intent.

## Product Decomposition
- [.memory-bank/epics/index.md](epics/index.md): L2 MVP epics.

## Input Artifacts
- [doc/BRIEF.md](../doc/BRIEF.md): продуктовый brief и privacy tone.
- [doc/GLOSSARY.md](../doc/GLOSSARY.md): полный MVP glossary.
- [doc/EndpointMap.md](../doc/EndpointMap.md): endpoint/DTO/event skeleton.

## Normative domains
- [.memory-bank/contracts/](contracts/): Контракты интерфейсов и boundary specs.
- [.memory-bank/contracts/security-and-platform.md](contracts/security-and-platform.md): security/platform contract for auth, privacy, RBAC, retention, idempotency, outbox/SSE and errors.
- [.memory-bank/contracts/api-contract.md](contracts/api-contract.md): API/DTO/error/validation contract.
- [.memory-bank/contracts/mutation-contract.md](contracts/mutation-contract.md): mutation, idempotency and outbox contract.
- [.memory-bank/contracts/data-model-contract.md](contracts/data-model-contract.md): persistence ownership and cross-slice data boundaries.
- [.memory-bank/states/](states/): Lifecycle/state rules.
- [.memory-bank/runbooks/](runbooks/): Operational procedures.
- [.memory-bank/testing/index.md](testing/index.md): Verification basis и quality gates.
- [.memory-bank/testing/feature-gates.md](testing/feature-gates.md): per-feature done gates.

## Compatibility note
- Duo docs в `architecture/` и `guides/` остаются валидными.
- Этот слой уточняет source-of-truth, а не отменяет duo docs.
- `doc/ARCHITECTURE.md` is the canonical architecture source; detailed ADRs/contracts/states may further refine it.

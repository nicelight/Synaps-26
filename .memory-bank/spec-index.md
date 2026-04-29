---
description: Реестр normative docs и маршрутизация по source-of-truth документам.
status: active
owner: architecture
last_updated: 2026-04-28
source_of_truth:
  - .memory-bank/spec-index.md
  - doc/PRD.md
  - doc/BRIEF.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
  - doc/ARCHITECTURE.md
---
# Spec Index

## Purpose
- Используй этот файл как роутер по явным normative docs.
- Если раздел не нужен проекту, оставь ссылку-плейсхолдер или отметь `not used`.

## Global
- [.memory-bank/glossary.md](glossary.md): Термины и agreed vocabulary.
- [.memory-bank/invariants.md](invariants.md): Глобальные MUST/NEVER правила.
- [.memory-bank/product.md](product.md): Product brief L1.
- [.memory-bank/requirements.md](requirements.md): REQ list and RTM.
- [doc/ARCHITECTURE.md](../doc/ARCHITECTURE.md): canonical architecture source for contours, slices, layers and shared-boundary rules.
- [.memory-bank/architecture/codebase-baseline.md](architecture/codebase-baseline.md): descriptive as-is implementation baseline; use for brownfield context, not product intent.

## Product Decomposition
- [.memory-bank/epics/index.md](epics/index.md): L2 MVP epics.
- [.memory-bank/features/index.md](features/index.md): L3 MVP features.
- [.memory-bank/spec-backlog.md](spec-backlog.md): missing spec backlog and priorities before implementation task generation.
- [.memory-bank/tasks/backlog.md](tasks/backlog.md): L4 backlog router, scheduler status and wave task-card entrypoint.
- [.memory-bank/tasks/plans/index.md](tasks/plans/index.md): L4 implementation plan router for `IMPL-FT-001` through `IMPL-FT-016`.

## Input Artifacts
- [doc/PRD.md](../doc/PRD.md): рабочий PRD MVP.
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

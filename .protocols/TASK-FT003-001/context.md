---
description: Execution context for TASK-FT003-001 Status Topics And Presets.
status: active
---
# TASK-FT003-001 Context

## Loaded Inputs
- `AGENTS.md`: specs-first, docs-first, slice/layer/contour micro-check, no commit without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog state transitions, gates and MB-SYNC required.
- `.memory-bank/mbb/index.md`: Memory Bank rules and frontmatter requirements.
- `.memory-bank/spec-index.md`: normative router.
- `.memory-bank/index.md`: project navigation.
- `.memory-bank/tasks/backlog.md`: task is in Ready Queue before start.
- `.memory-bank/tasks/backlog-w1.md`: task card for `TASK-FT003-001`.
- `.memory-bank/product.md`: map-first geo-social presence and starting status in onboarding flow.
- `.memory-bank/requirements.md`: `REQ-008` preset topic groups and custom status gate.
- `doc/ARCHITECTURE.md`: canonical modular monolith slice/layer/contour rules.
- `.memory-bank/features/FT-003-status-selection.md`: acceptance criteria and endpoint targets.
- `.memory-bank/tasks/plans/IMPL-FT-003.md`: feature implementation plan.
- `.memory-bank/contracts/api-contract.md`: `/api/v1` endpoint and DTO/error rules.
- `.memory-bank/contracts/data-model-contract.md`: `StatusTopic`, `StatusPreset`, `CharacterSocialState` ownership.
- `.memory-bank/contracts/mutation-contract.md`: mutation rules; current task avoids mutation endpoint.
- `.memory-bank/contracts/security-and-platform.md`: event payload and anti-leak rules; current task emits no event.
- `.memory-bank/testing/index.md` and `.memory-bank/testing/feature-gates.md`: quality gates and FT-003 test expectations.
- `doc/GLOSSARY.md` and `.memory-bank/glossary.md`: status vocabulary routing; durable glossary has no separate status-topic labels beyond feature spec.
- `.memory-bank/architecture/codebase-baseline.md`: current implementation baseline.
- `doc/EndpointMap.md`: `/status-topics` and `/characters/me/status` status-selection map; mutation excluded by task scope.
- `doc/PRD.md`: `StatusTopic` and `StatusPreset` data shape.

## Richer Inputs Found
- Source Artifacts: `.memory-bank/features/FT-003-status-selection.md`, `.memory-bank/requirements.md`, `.memory-bank/contracts/mutation-contract.md` from `IMPL-FT-003`.
- Constraints/Invariants: `status-selection` owns ongoing status rules; onboarding can require starting status but does not own them.
- Verification Targets: `/api/v1/status-topics` returns MVP topics; topic/preset seed and inactive preset rejection tests.

## Fallback
- No standalone feature-specific API/data contract exists for `StatusTopicsResponse`; fallback basis is `FT-003`, `doc/EndpointMap.md`, PRD data shape and global API/data contracts.

## Micro-Check
- Owning capability slice: `status-selection`.
- Owning contour: User / Telegram Mini App API contour.
- Touched layers: `domain`, `application`, `infrastructure`, and minimal `presentation` DTO helper if needed; DB migration/seed may be used for persistence contract.
- Shared extraction: not justified; status topics/presets are slice-owned business vocabulary, not reusable shared primitives.

## Scope Boundaries
- Implement: MVP status topic/preset seed contract, `/api/v1/status-topics` response model/helper, inactive preset rejection domain/application rule.
- Do not implement: current status mutation endpoint, UI, auth/session, map reflection, custom status gate mutation.

---
description: Execution context for TASK-W0-001 Project Skeleton.
status: active
---
# TASK-W0-001 Context

## Task
- TASK-ID: TASK-W0-001
- Goal: Project Skeleton
- Feature: FT-001..FT-016
- REQs: REQ-001, REQ-021, REQ-022, REQ-023, REQ-027

## Loaded Sources
- `.memory-bank/commands/execute.md`: required execution protocol.
- `.memory-bank/mbb/index.md`: Memory Bank rules.
- `.memory-bank/spec-index.md`: normative document router.
- `doc/ARCHITECTURE.md`: canonical modular monolith architecture.
- `.memory-bank/index.md`: navigation.
- `.memory-bank/product.md`: product/core constraints.
- `.memory-bank/requirements.md`: REQ list and RTM.
- `.memory-bank/tasks/backlog.md`: TASK-W0-001 card.
- `.memory-bank/features/index.md`: FT-001..FT-016 feature routing.
- `.memory-bank/epics/index.md`: EP-001..EP-005 routing.
- `.memory-bank/architecture/slice-boundaries.md`: slice ownership and dependency rules.
- `.memory-bank/contracts/security-and-platform.md`: security/platform guardrails.
- `.memory-bank/contracts/api-contract.md`: API/error-envelope guardrails.
- `.memory-bank/contracts/mutation-contract.md`: operation_id/outbox guardrails.
- `.memory-bank/testing/index.md`: quality gates.
- `.memory-bank/testing/feature-gates.md`: global done gate and per-feature gate basis.

## Richer Inputs
- No task-card richer fields were found for `Source Artifacts`, `Normative Inputs`, `Constraints`, `Invariants`, or `Verification Targets` beyond the classic backlog fields.
- Fallback used: feature index + requirements + architecture + contracts + testing docs.

## Architecture Micro-Check
- Owning capability slice: cross-cutting W0 foundation/integration task for all MVP slices; no product slice business behavior is implemented.
- Owning contour: repository foundation across backend API, Mini App frontend, Web Admin frontend and platform/realtime contours.
- Touched layers: source-root/module-boundary only; backend slice layer directories (`presentation`, `application`, `domain`, `infrastructure`) and platform roots.
- Shared extraction: not justified; only architecture-prescribed `platform/` directories are created, without shared business logic.

## Scope Guard
- Implement minimal Node.js + TypeScript skeleton only.
- No external runtime dependencies.
- Dev tooling may include TypeScript because typecheck/build require it after `npm install`.

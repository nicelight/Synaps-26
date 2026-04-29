---
description: Execution context for TASK-FT002-001 Location Decision And Settings Domain.
status: active
---
# TASK-FT002-001 Context

## Loaded Rules And Specs
- `AGENTS.md`: specs-first, docs-first, UTF-8, no destructive git, no commits without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog state sync, gates and MB-SYNC.
- `.memory-bank/mbb/index.md`: Memory Bank frontmatter/router rules.
- `.memory-bank/spec-index.md`: normative router.
- `.memory-bank/product.md`: display/verified location split and backend geo authority.
- `.memory-bank/requirements.md`: REQ-006, REQ-007, REQ-024, REQ-025.
- `doc/ARCHITECTURE.md`: modular monolith, map-presence ownership, location report flow, shared boundaries.
- `.memory-bank/features/FT-002-map-presence.md`: location/report/settings acceptance criteria.
- `.memory-bank/tasks/plans/IMPL-FT-002.md`: implementation plan.
- `.memory-bank/contracts/security-and-platform.md`: location privacy, retention and event payload constraints.
- `.memory-bank/contracts/api-contract.md`: stable geo error codes and DTO privacy rules.
- `.memory-bank/contracts/mutation-contract.md`: high-rate location report exception.
- `.memory-bank/contracts/data-model-contract.md`: map-presence ownership of location/trust data.
- `.memory-bank/states/state-machines-baseline.md`: LocationState `clean|suspicious|stale|denied`.
- `.memory-bank/testing/index.md` and `.memory-bank/testing/feature-gates.md`: unit/integration and FT-002 gates.
- `.memory-bank/architecture/codebase-baseline.md`: current skeleton and test harness baseline.

## Task Card
- Source: `.memory-bank/tasks/backlog-w1.md` / `TASK-FT002-001`.
- Richer inputs found: task card, implementation plan, feature spec, contracts, state baseline and testing docs.
- Fallback: not needed beyond named docs.

## Scope Boundary
- Owning slice: `map-presence`.
- Owning contour: User contour / Telegram Mini App backend decisions.
- Touched layers: `domain`, `application`, tests.
- Shared extraction: not justified; rules are feature-specific map-presence policies.
- Explicit non-scope: viewport endpoint, UI, SSE, persistence repository, auth/session, map provider runtime.

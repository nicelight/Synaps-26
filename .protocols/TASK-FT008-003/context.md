---
description: Execution context for TASK-FT008-003 Friendship UI And Admin Removal Hook.
status: active
---
# TASK-FT008-003 Context

## Scope
- Task: `TASK-FT008-003` Friendship UI And Admin Removal Hook.
- Owning slice: `friendship`.
- Contour: User / Telegram Mini App; admin removal is contract-only hook shape, disabled until backend/admin foundation exists.
- Touched layers: frontend presentation/app helpers and e2e/static tests.
- Shared extraction: not justified; UI state, injected clients and admin hook contracts stay local to `frontend/src/features/friendship/**`.

## Loaded Inputs
- `AGENTS.md`
- `C:/Users/Acer/.config/opencode/skills/frontend-skill/GUIDE.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/features/FT-008-friendship.md`
- `.memory-bank/tasks/plans/IMPL-FT-008.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/testing/feature-gates.md`
- `doc/EndpointMap.md` friendship and moderation/admin sections
- Backend progress/handshake implementation and tests: `backend/src/slices/friendship/**`, `tests/integration/friendship-*.test.mjs`, `tests/unit/friendship-domain.test.mjs`, `tests/integration/contracts/events/friendship-events-contract.test.mjs`

## Richer Inputs
- Task-card fields found in `.memory-bank/tasks/backlog-w2.md`: dependencies, touched files, tests, verify target and docs.
- Implementation plan found: `IMPL-FT-008` goals, steps, quality gates and UAT.
- Contract inputs found: EndpointMap friendship endpoints/errors/events, mutation `operation_id`, security `friendship.*` event allowlist and admin/moderation deny-by-default RBAC rules.
- Backend contract basis found: progress unlock after same public glade `10` messages each; handshake uses `5 m`, `10 sec` freshness and safe event payloads without raw exact coordinates.

## Constraints
- Implement only `TASK-FT008-003`.
- Do not implement backend changes, admin runtime access, auth/session, direct geolocation or moderation UI beyond hook shape.
- Use injected client command contracts with `operation_id` for mutation calls.
- Admin removal hook must remain disabled/role-gated until backend/admin foundation exists.
- Keep mobile-first Telegram Mini App UI restrained and low runtime cost.

## Frontend Thesis
- Visual thesis: a calm compact friendship panel shows progress, exact-action readiness and one bottom CTA without heavy chrome.
- Content plan: progress status, unlock requirement, handshake confirmation copy, removal/admin-hook status.
- Interaction thesis: locked/unlocked CTA is state-only; confirmation feedback explains distance/freshness; denied removal is explicit and non-animated except one cheap CSS transition.
- Runtime thesis: pure TypeScript models plus static HTML/CSS strings, no dependencies, no browser geolocation and no runtime CSS-in-JS.

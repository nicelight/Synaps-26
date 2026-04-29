---
description: Fresh-context architecture review after W0 autonomous wave.
status: final
task_id: TASK-MB-REVIEW
stage_id: S-01-W0
---
# TASK-MB-REVIEW S-01-W0 Architecture Review

## Scope
- Review mode: fresh-context architecture review after W0 prerequisite wave `TASK-W0-001`..`TASK-W0-009`.
- Focus: C4 model, slice/contour boundaries, ADR consistency and P0/P1 blockers before transition to W1/W3 runtime work.
- Sources read: `AGENTS.md`, `.tasks/TASK-MB-REVIEW/REQUEST.md`, `doc/ARCHITECTURE.md`, `.memory-bank/spec-index.md`, `.memory-bank/architecture/*`, `.memory-bank/adrs/*`, `.memory-bank/contracts/*`, `.memory-bank/tasks/backlog.md`, W0 final reports.

## Verdict
- VERDICT: REJECT

## Findings

### P1 — W3 runtime tasks are marked ready without required auth/session/account boundary prerequisites
- Evidence:
  - `doc/ARCHITECTURE.md` requires command/query flows to perform auth/session and RBAC before application/domain work (`Command Flow`, `Query Flow`) and defines User/Admin/Realtime contours as authenticated boundaries.
  - `.memory-bank/contracts/security-and-platform.md` requires Telegram-authenticated sessions, deny-by-default RBAC and authenticated character sessions for SSE topic authorization.
  - `.memory-bank/tasks/backlog.md` keeps `TASK-FT001-001 — Telegram Auth And Session` blocked, but marks these W3 runtime cards `ready`:
    - `TASK-FT012-001 — Reports Domain And API`, depends only on W0 skeleton/db/event specs.
    - `TASK-FT013-001 — Admin RBAC And Role Changes`, depends only on W0 skeleton/db/event specs.
    - `TASK-FT016-001 — SSE Connection And Cursor Lifecycle`, depends only on W0 skeleton/db.
- Why this blocks W3:
  - Reports require an authenticated reporter/target context and case/audit ownership.
  - Admin RBAC and role changes operate on `Account` roles while `Account` is owned by `account-and-character-onboarding` and the auth/session boundary is not implemented.
  - SSE explicitly requires authenticated character session and delivery-time topic authorization; implementing it before auth/session risks a transport-first design that either stubs security or bakes in a wrong boundary.
- Required fix:
  - Do not transition these W3 cards to autonomous execution until backlog dependencies are corrected.
  - At minimum, gate `TASK-FT012-001`, `TASK-FT013-001` and `TASK-FT016-001` behind the implemented auth/session/account foundation, or split them into contract-only/platform skeleton subtasks that cannot expose runtime endpoints and are clearly not production behavior.

## Non-Blocking Observations
- W0 architecture prerequisites are otherwise directionally sound: modular layered monolith, vertical slices, server-authoritative geo, HTTP+SSE+PostgreSQL outbox, cookie-first Telegram WebView session ADR, MapLibre provider ADR, admin chat access policy, notification matrix and event payload allowlists are present and aligned with the C4 model.
- `doc/ARCHITECTURE.md` still lists some decisions as open even after W0 narrowed them through ADRs/contracts, especially map provider and chat access/retention wording. This is documentation drift, but not a P1 blocker because the safer ADR/contract defaults are explicit and affected risky runtime cards are mostly blocked.
- W1 ready backend-domain cards (`TASK-FT001-002`, `TASK-FT002-001`, `TASK-FT003-001`, `TASK-FT004-001`) are compatible with the slice/layer model if agents keep them domain/application scoped and do not create unauthenticated public runtime endpoints prematurely.

## Fix List Before W3 Runtime Work
- Update `.memory-bank/tasks/backlog.md` statuses/dependencies for W3 runtime cards that require auth/session/account/character context.
- If early W3 platform work is desired, split cards into safe non-runtime preparatory tasks with explicit boundaries, no public endpoint exposure and verification that no domain/security rules are bypassed.
- Re-run S-01/S-03 review after backlog dependency correction.

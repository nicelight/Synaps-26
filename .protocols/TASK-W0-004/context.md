---
description: Execution context for TASK-W0-004 Telegram WebView Session Decision.
status: active
---
# TASK-W0-004 Context

## Task
- TASK-ID: `TASK-W0-004`
- Title: Telegram WebView Session Decision
- Type: docs/ADR only; no runtime code changes.
- Backlog source: `.memory-bank/tasks/backlog.md`

## Loaded Sources
- `AGENTS.md`: specs-first rules, Docs First, no commit without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog state transitions and verification gates.
- `.memory-bank/mbb/index.md`: Memory Bank formatting and navigation rules.
- `.memory-bank/spec-index.md`: normative source router.
- `.memory-bank/index.md`: Memory Bank table of contents.
- `.memory-bank/product.md`: Telegram Mini App product context.
- `.memory-bank/requirements.md`: REQ-001, REQ-002, REQ-003, REQ-027.
- `doc/ARCHITECTURE.md`: canonical contours, platform auth/session boundary and open decisions.
- `.memory-bank/epics/EP-001-foundation-map-presence.md`: onboarding and map foundation context.
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`: auth/session gate before `/auth/telegram` implementation.
- `.memory-bank/contracts/security-and-platform.md`: Telegram auth/session and storage constraints.
- `.memory-bank/adrs/index.md`, `.memory-bank/adrs/ADR-000-template.md`: ADR format and navigation.
- `.protocols/FT-001/decision-log.md`, `.protocols/FT-001/plan.md`: FT-001 blocker and gate.
- `.protocols/AUTONOMOUS-RUN/status.md`: autonomous queue and previous gate status.

## Richer Inputs
- Found explicit task-card fields: Feature, REQs, touched docs, tests, verify and docs targets.
- Fallback not required beyond FT-001 and security/platform specs.

## Scope Micro-Check
- Owning capability slice: `account-and-character-onboarding`.
- Owning contour: User / Telegram Mini App.
- Touched layers: durable specs and platform contract only; no runtime layer implementation.
- Shared extraction: not applicable; this is a docs decision and guardrail.

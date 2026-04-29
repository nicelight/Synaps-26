---
description: Execution context for TASK-FT001-003 onboarding UI flow.
status: active
---
# TASK-FT001-003 Context

## Task
- TASK-ID: `TASK-FT001-003`
- Feature: `FT-001 Account And Character Onboarding`
- User decision: HTTP-only cookie session is the working default.

## Loaded Normative Inputs
- `AGENTS.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/tasks/plans/IMPL-FT-001.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `doc/EndpointMap.md` auth/onboarding/status sections
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.tasks/TASK-W0-010/TASK-W0-010-S-IMPL-final-report-code-01.md`
- `.tasks/TASK-W0-010/TASK-W0-010-S-RED-VERIFY-final-report-code-01.md`

## Architecture Scope
- Owning slice: `account-and-character-onboarding`.
- Owning contour: User / Telegram Mini App.
- Touched layers: frontend app/ui; minimal backend presentation glue only if required by existing code.
- Shared extraction: not justified; onboarding-specific flow stays local, auth uses existing platform/session boundary.

## Constraints
- Use `/api/v1/auth/telegram` with HTTP-only cookie session.
- Do not introduce bearer token, localStorage token or sessionStorage token fallback.
- Important onboarding mutations use `operation_id`; frontend must preserve snake_case compatibility.
- Required flow: auth/session status, profile basics, geo consent/status/profile steps, starting status required before map.
- No direct geolocation exact-action implementation beyond consent UI.
- Error copy must be safe and must not expose raw Telegram `initData`, session secrets or internal details.

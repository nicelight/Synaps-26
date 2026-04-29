---
description: Wave W0 foundation and prerequisite task cards for Synaps MVP backlog.
status: draft
---
# W0 Foundation And Prerequisites

## Scheduler Refresh 09
- `TASK-W0-010` moved to `done` by user decision: implement HTTP-only cookie session as the working default now, without waiting for separate Telegram WebView evidence.
- Red-verification is PASS; residual production Telegram WebView cookie round-trip evidence remains a deployment-readiness risk, not a scheduler blocker for implementation dependencies.


### TASK-W0-001 — Project Skeleton
- TASK-ID: TASK-W0-001
- Status: done
- Wave: W0
- Feature: FT-001..FT-016
- REQs: REQ-001, REQ-021, REQ-022, REQ-023, REQ-027
- Depends on: none
- Touched files: `package.json`, `tsconfig*.json`, `backend/src/**`, `frontend/src/**`, `frontend-admin/src/**`, `tests/**`
- Tests: smoke test for workspace scripts and module imports
- Verify: `npm run lint`, `npm run typecheck`, `npm test`
- Docs: `.memory-bank/tasks/backlog.md`, `.memory-bank/changelog.md`

### TASK-W0-002 — Database Migration Foundation
- TASK-ID: TASK-W0-002
- Status: done
- Wave: W0
- Feature: FT-001..FT-016
- REQs: REQ-006, REQ-007, REQ-021, REQ-024, REQ-027
- Depends on: none
- Touched files: `backend/src/db/**`, `backend/src/platform/config/**`, `tests/db/**`
- Tests: migration up/down smoke, PostGIS availability check, transaction test
- Verify: migrations run on empty PostgreSQL/PostGIS database
- Docs: `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/changelog.md`

### TASK-W0-003 — Testing And E2E Harness
- TASK-ID: TASK-W0-003
- Status: done
- Wave: W0
- Feature: FT-001..FT-016
- REQs: REQ-001..REQ-027
- Depends on: none
- Touched files: `tests/**`, `playwright.config.*`, `vitest.config.*`, `backend/test-utils/**`
- Tests: harness self-test for unit, integration and e2e layers
- Verify: all empty harness gates produce deterministic PASS/FAIL
- Docs: `.memory-bank/testing/feature-gates.md`, `.memory-bank/changelog.md`

### TASK-W0-004 — Telegram WebView Session Decision
- TASK-ID: TASK-W0-004
- Status: done
- Wave: W0
- Feature: FT-001
- REQs: REQ-001, REQ-002, REQ-003, REQ-027
- Depends on: none
- Touched files: `.memory-bank/adrs/**`, `.protocols/FT-001/decision-log.md`, `doc/ARCHITECTURE.md`
- Tests: documented manual/prototype evidence for cookie behavior or ADR fallback
- Verify: approved ADR confirms HTTP-only cookie path or explicitly blocks unsafe storage
- Docs: `.memory-bank/adrs/`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`

### TASK-W0-005 — Map Provider ADR
- TASK-ID: TASK-W0-005
- Status: done
- Wave: W0
- Feature: FT-002
- REQs: REQ-001, REQ-004, REQ-005
- Depends on: none
- Touched files: `.memory-bank/adrs/**`, `.protocols/FT-002/decision-log.md`, `doc/ARCHITECTURE.md`
- Tests: provider feasibility note for MapLibre style/tile loading and mobile WebView constraints
- Verify: ADR names MVP map tile/style provider and fallback behavior
- Docs: `.memory-bank/adrs/`, `.memory-bank/changelog.md`

### TASK-W0-006 — Admin Chat Access And Search Spec
- TASK-ID: TASK-W0-006
- Status: done
- Wave: W0
- Feature: FT-005, FT-006, FT-011, FT-012, FT-013
- REQs: REQ-010, REQ-017, REQ-018, REQ-026, REQ-027
- Depends on: none
- Touched files: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/runbooks/moderation-case-access.md`, `.memory-bank/spec-backlog.md`
- Tests: checklist review for scope, retention, redaction, audit and case grants
- Verify: broad `/admin/chat-search` remains blocked or receives explicit approved scope
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`

### TASK-W0-007 — Telegram Notification Matrix Spec
- TASK-ID: TASK-W0-007
- Status: done
- Wave: W0
- Feature: FT-015
- REQs: REQ-020, REQ-027
- Depends on: none
- Touched files: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/features/FT-015-telegram-notifications.md`, `.protocols/FT-015/decision-log.md`
- Tests: matrix review for trigger, recipient, payload, rate limit and opt-out behavior
- Verify: only approved notification categories are implementation-ready
- Docs: `.memory-bank/spec-backlog.md`, `.memory-bank/changelog.md`

### TASK-W0-008 — Event Payload Allowlists And Topic Auth Spec
- TASK-ID: TASK-W0-008
- Status: done
- Wave: W0
- Feature: FT-001..FT-016
- REQs: REQ-021, REQ-022, REQ-023, REQ-024, REQ-027
- Depends on: none
- Touched files: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/testing/feature-gates.md`
- Tests: contract checklist for every initial event group and forbidden fields
- Verify: event-producing tasks can name `EventPayloadSpec` before execution
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`

### TASK-W0-009 — Family Meet-In-One-Place Spec
- TASK-ID: TASK-W0-009
- Status: done
- Wave: W0
- Feature: FT-009
- REQs: REQ-014, REQ-027
- Depends on: none
- Touched files: `.memory-bank/features/FT-009-family-foundation.md`, `.protocols/FT-009/decision-log.md`, `.memory-bank/spec-backlog.md`
- Tests: acceptance review for distance, freshness, accuracy and founder synchronization rules
- Verify: family creation implementation can enforce a concrete location threshold
- Docs: `.memory-bank/features/FT-009-family-foundation.md`, `.memory-bank/changelog.md`

### TASK-W0-010 — Telegram WebView Cookie Round-Trip Evidence
- TASK-ID: TASK-W0-010
- Status: done
- Wave: W0
- Feature: FT-001
- REQs: REQ-001, REQ-002, REQ-003, REQ-027
- Depends on: TASK-W0-004
- Touched files: `backend/src/platform/auth/**`, `backend/src/slices/account-and-character-onboarding/presentation/**`, `tests/integration/auth-session.test.mjs`, `.protocols/FT-001/decision-log.md`, `.memory-bank/adrs/ADR-004-telegram-webview-session.md`, `.memory-bank/changelog.md`
- Tests: Telegram initData signature/stale-boundary validation, HTTP-only `Secure` `SameSite=None` cookie set/extract/clear, public auth error envelope and no token body.
- Verify: `npm run lint`, `npm run typecheck`, `npm test`; production Telegram WebView cookie round-trip remains deployment evidence, not an implementation blocker.
- Docs: `.protocols/FT-001/decision-log.md`, `.memory-bank/changelog.md`


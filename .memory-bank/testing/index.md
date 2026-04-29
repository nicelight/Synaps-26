---
description: Стратегия тестирования и верификации (quality gates, anti-cheat, UI/e2e).
status: active
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# Testing & Verification

## Quality gates
- lint / typecheck
- unit tests for domain rules and state machines
- integration tests for endpoint contracts, geo rules, idempotency and access control
- e2e tests for critical user flows
- security/privacy checks for sensitive location/auth logging and moderator/admin access
- [.memory-bank/testing/feature-gates.md](feature-gates.md): minimum per-feature verification gates before a task can be marked done.

## Unit Test Priorities
- Nickname, gender lock, status and family tag/name validation.
- Location state decisions: freshness, accuracy, impossible speed and suspicious state.
- Glade visibility, participant roles, friendship progress and family vote thresholds.
- State machines listed in PRD section 14 before implementing the related slice.

## Integration Test Priorities
- `operation_id` idempotency for important mutations.
- OutboxEvent creation in the same transaction as domain changes.
- Endpoint error envelope and stable error codes.
- Geo containment for glade, district, spot, handshake and mini-game rules.
- RBAC for admin/moderator/user contours.

## E2E Priorities
- Onboarding cannot complete without geo consent, gender and starting status.
- Mini App opens to map and renders beams/statuses instead of avatars.
- User joins first glade chat, starts whisper and writes district chat when allowed.
- Friendship path from public messages to handshake confirmation.
- Family creation, congress access and admin report/location operations.

## Anti-Cheat / Privacy Rules
- Do not trust client-side map calculations for exact actions.
- Do not log `initData`, provider secrets or exact location payloads in application logs.
- High-rate location reports require rate-limit/deduplication checks.
- Location retention defaults: recent reports `72 hours`, anomaly events `180 days`.
- Media messages must disappear from chat and server after `5 minutes`.

## UI verification
- Prefer Playwright / agent-browser / CDP for UI flows when available
- Store screenshots/videos/traces in .tasks/TASK-XXX/
- In Memory Bank keep only links + short conclusions

## Artifacts
- screenshots/logs/videos → .tasks/TASK-XXX/
- in Memory Bank store only links + conclusions

## Current Harness Baseline
- Current implementation uses Node's built-in `node:test` plus custom scripts in `tests/`.
- `npm run lint` checks required package scripts, source roots and UTF-8 without BOM for source/test roots.
- `npm run test:harness` verifies that unit, integration and e2e layer gates are discoverable.
- `npm run test:unit`, `npm run test:integration` and `npm run test:e2e` run layer-specific Node test files through `tests/harness/run-layer.mjs`.
- `npm run test:security` runs focused security/privacy tests under `tests/security/*.test.mjs`.
- `npm run test:admin` runs focused admin-contour tests under `tests/admin/*.test.mjs`.
- `tests/realtime/*.test.mjs` covers platform realtime SSE connection/cursor/topic-filter primitives.
- `npm test` builds TypeScript, runs the harness self-test, smoke plus DB migration and realtime tests, unit/integration/security/admin/e2e gates.
- `npm run db:verify` requires a configured PostgreSQL/PostGIS database through `DATABASE_URL`; missing real DB verification is tracked in [.memory-bank/bugs/BUG-W0-002-DB-VERIFY.md](../bugs/BUG-W0-002-DB-VERIFY.md).

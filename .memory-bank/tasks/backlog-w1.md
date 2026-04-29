---
description: Wave W1 foundation product-slice task cards for Synaps MVP backlog.
status: draft
---
# W1 Foundation Product Slices

## Scheduler Refresh 09
- `TASK-FT001-003` is done with frontend onboarding/auth integration against the `TASK-W0-010` HTTP-only cookie-session default; ready queue now continues with the non-FT001 cards already promoted by their own dependencies.

## Scheduler Refresh 08
- `TASK-FT001-001` is satisfied by the code-bearing `TASK-W0-010` unblocker; `TASK-FT001-003` is promoted to `ready` because auth/session and onboarding domain dependencies are done.
- Recent W1 evidence remains unchanged: `TASK-FT004-003` is `done` with verification PASS and red-verification PASS.


### TASK-FT001-001 — Telegram Auth And Session
- TASK-ID: TASK-FT001-001
- Status: done
- Wave: W1
- Feature: FT-001
- REQs: REQ-001, REQ-002, REQ-003, REQ-023, REQ-027
- Depends on: TASK-W0-001, TASK-W0-004, TASK-W0-010
- Note: satisfied by `TASK-W0-010`, which implemented Telegram `initData` validation, HTTP-only cookie session issue/extract/clear, generic error envelopes and route/controller tests.
- Touched files: `backend/src/platform/auth/**`, `backend/src/slices/account-and-character-onboarding/presentation/**`, `tests/auth/**`
- Tests: Telegram signature, stale auth, session rotation and auth error-envelope tests
- Verify: `/api/v1/auth/telegram` authenticates without logging raw `initData`
- Docs: `.protocols/FT-001/decision-log.md`, `.memory-bank/changelog.md`

### TASK-FT001-002 — Account Character Onboarding Domain
- TASK-ID: TASK-FT001-002
- Status: done
- Wave: W1
- Feature: FT-001
- REQs: REQ-002, REQ-003, REQ-021, REQ-023
- Depends on: TASK-W0-001, TASK-W0-002, TASK-W0-008
- Touched files: `backend/src/slices/account-and-character-onboarding/**`, `backend/src/db/migrations/**`, `tests/onboarding/**`
- Tests: Account/Character creation, nickname rules, gender lock, avatar fallback, `wanderer/provisional` tests
- Verify: onboarding state blocks normal use until required fields are complete
- Docs: `.memory-bank/tasks/plans/IMPL-FT-001.md`, `.memory-bank/changelog.md`

### TASK-FT001-003 — Onboarding UI Flow
- TASK-ID: TASK-FT001-003
- Status: done
- Wave: W1
- Feature: FT-001
- REQs: REQ-001, REQ-003
- Depends on: TASK-FT001-001, TASK-FT001-002, TASK-W0-003
- Touched files: `frontend/src/features/onboarding/**`, `frontend/src/app/**`, `tests/e2e/onboarding/**`
- Tests: e2e required path, geo-denial animation/text, starting status required, cookie-session HTTP client credentials and safe errors
- Verify: new user cannot reach map without completing onboarding; frontend auth uses `/api/v1/auth/telegram` cookie session and no bearer/local token storage
- Docs: `.memory-bank/tasks/plans/IMPL-FT-001.md`, `.memory-bank/changelog.md`, `.protocols/TASK-FT001-003/*`

### TASK-FT002-001 — Location Decision And Settings Domain
- TASK-ID: TASK-FT002-001
- Status: done
- Wave: W1
- Feature: FT-002
- REQs: REQ-006, REQ-007, REQ-024, REQ-025
- Depends on: TASK-W0-001, TASK-W0-002
- Touched files: `backend/src/slices/map-presence/domain/**`, `backend/src/slices/map-presence/application/**`, `tests/map-presence/**`
- Tests: freshness, accuracy, impossible speed, suspicious state, settings ranges/defaults
- Verify: suspicious location may update display but cannot authorize exact actions
- Docs: `.memory-bank/tasks/plans/IMPL-FT-002.md`, `.memory-bank/changelog.md`

### TASK-FT002-002 — Viewport Character Query
- TASK-ID: TASK-FT002-002
- Status: done
- Wave: W1
- Feature: FT-002
- REQs: REQ-004, REQ-005, REQ-006, REQ-024
- Depends on: TASK-FT002-001, TASK-W0-008
- Touched files: `backend/src/slices/map-presence/presentation/**`, `backend/src/slices/map-presence/application/**`, `backend/src/slices/map-presence/infrastructure/**`, `tests/integration/map-presence/**`
- Tests: `30` marker limit, ordering, invisibility, redacted display-location, forbidden verified-location payload
- Verify: `/api/v1/map/characters` returns beams/status previews only
- Docs: `.memory-bank/tasks/plans/IMPL-FT-002.md`, `.memory-bank/changelog.md`

### TASK-FT002-003 — MapLibre Map UI
- TASK-ID: TASK-FT002-003
- Status: done
- Wave: W1
- Feature: FT-002
- REQs: REQ-001, REQ-004, REQ-005
- Depends on: TASK-W0-005, TASK-FT002-002, TASK-W0-003
- Touched files: `frontend/src/features/map/**`, `frontend/src/platform/map/**`, `tests/e2e/map/**`
- Tests: map-first e2e, beams not avatars, mobile viewport smoke
- Verify: Mini App opens on map and displays beam markers with status text
- Docs: `.memory-bank/tasks/plans/IMPL-FT-002.md`, `.memory-bank/changelog.md`

### TASK-FT002-004 — Map Presence Realtime Readiness
- TASK-ID: TASK-FT002-004
- Status: done
- Wave: W1
- Feature: FT-002
- REQs: REQ-005, REQ-006, REQ-022, REQ-024
- Depends on: TASK-FT002-001, TASK-W0-008
- Touched files: `backend/src/slices/map-presence/application/**`, `backend/src/platform/outbox/**`, `tests/contracts/events/**`
- Tests: `map.marker_updated` allowlist and topic auth contract tests
- Verify: no map event includes raw `verified_location`
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`

### TASK-FT003-001 — Status Topics And Presets
- TASK-ID: TASK-FT003-001
- Status: done
- Wave: W1
- Feature: FT-003
- REQs: REQ-008
- Depends on: TASK-W0-001, TASK-W0-002
- Touched files: `backend/src/slices/status-selection/**`, `backend/src/db/seeds/**`, `tests/status-selection/**`
- Tests: topic/preset seed and inactive preset rejection tests
- Verify: `/api/v1/status-topics` returns MVP topics
- Docs: `.memory-bank/tasks/plans/IMPL-FT-003.md`, `.memory-bank/changelog.md`

### TASK-FT003-002 — Current Status Mutation
- TASK-ID: TASK-FT003-002
- Status: done
- Wave: W1
- Feature: FT-003
- REQs: REQ-008, REQ-021, REQ-023
- Depends on: TASK-FT003-001, TASK-W0-008
- Touched files: `backend/src/slices/status-selection/presentation/**`, `backend/src/slices/status-selection/application/**`, `tests/status-selection/**`
- Tests: custom status gate, idempotency, `CUSTOM_STATUS_LOCKED`, `character.status_updated` allowlist
- Verify: `/api/v1/characters/me/status` enforces family or `7` friends gate
- Docs: `.memory-bank/tasks/plans/IMPL-FT-003.md`, `.memory-bank/changelog.md`

### TASK-FT003-003 — Status Picker UI
- TASK-ID: TASK-FT003-003
- Status: done
- Wave: W1
- Feature: FT-003
- REQs: REQ-008
- Depends on: TASK-FT003-002, TASK-W0-003
- Touched files: `frontend/src/features/status/**`, `frontend/src/features/map/**`, `tests/e2e/status/**`
- Tests: preset selection e2e, locked custom status e2e, map reflection check
- Verify: custom status field is visible but locked with unlock explanation
- Docs: `.memory-bank/tasks/plans/IMPL-FT-003.md`, `.memory-bank/changelog.md`

### TASK-FT004-001 — GeoZone Domain And Validation
- TASK-ID: TASK-FT004-001
- Status: done
- Wave: W1
- Feature: FT-004
- REQs: REQ-011, REQ-012, REQ-018
- Depends on: TASK-W0-001, TASK-W0-002
- Touched files: `backend/src/slices/geo-zones-and-spots/domain/**`, `backend/src/db/migrations/**`, `tests/geo/**`
- Tests: polygon/multipolygon district validation, circle spot validation, short code validation
- Verify: validation contract rejects invalid geometry and disabled state misuse
- Docs: `.memory-bank/tasks/plans/IMPL-FT-004.md`, `.memory-bank/changelog.md`

### TASK-FT004-002 — User Spot Queries
- TASK-ID: TASK-FT004-002
- Status: done
- Wave: W1
- Feature: FT-004
- REQs: REQ-012
- Depends on: TASK-FT004-001, TASK-FT002-001
- Touched files: `backend/src/slices/geo-zones-and-spots/presentation/**`, `backend/src/slices/geo-zones-and-spots/application/**`, `tests/geo/**`
- Tests: active social/trash visibility and distance-dependent spot details
- Verify: far spots show only name/description; nearby spots show MVP options
- Docs: `.memory-bank/tasks/plans/IMPL-FT-004.md`, `.memory-bank/changelog.md`

### TASK-FT004-003 — Spot Map UI
- TASK-ID: TASK-FT004-003
- Status: done
- Wave: W1
- Feature: FT-004
- REQs: REQ-012
- Depends on: TASK-FT004-002, TASK-FT002-003
- Touched files: `frontend/src/features/geo/**`, `frontend/src/features/map/**`, `tests/e2e/geo-spots/**`
- Tests: social/trash visibility e2e and trash text check
- Verify: normal user map hides non-MVP spot types
- Docs: `.memory-bank/tasks/plans/IMPL-FT-004.md`, `.memory-bank/changelog.md`


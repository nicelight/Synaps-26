---
description: Verification evidence for TASK-FT003-001 Status Topics And Presets.
status: active
---
# TASK-FT003-001 Verification

## Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- Unit/integration coverage for MVP topic/preset seed contract and inactive preset rejection.

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- Unit tests: `tests/unit/status-selection-domain.test.mjs` covers required topic vocabulary, active-only topic/preset filtering and inactive preset rejection.
- Integration tests: `tests/integration/status-selection-application.test.mjs` covers `/api/v1/status-topics` route metadata/response DTO, seed SQL upsert contract and preset selection helper.

## Verdict
- PASS.

## Semantic Verdict
- SEMANTIC_VERDICT: pass.
- Red verification report: `.tasks/TASK-FT003-001/TASK-FT003-001-S-RED-VERIFY-final-report-code-01.md`.

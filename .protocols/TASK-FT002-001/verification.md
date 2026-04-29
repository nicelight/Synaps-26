---
description: Verification evidence for TASK-FT002-001 Location Decision And Settings Domain.
status: active
---
# TASK-FT002-001 Verification

## Status
- Verdict: PASS.
- SEMANTIC_VERDICT: pass.

## Gates
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Evidence
- Unit tests: `tests/unit/map-presence-domain.test.mjs` covers clean/stale/suspicious/denied decisions, freshness, accuracy, impossible speed, exact-action authorization and settings defaults/ranges.
- Integration tests: `tests/integration/map-presence-application.test.mjs` covers application orchestration for suspicious display-only reports, clean exact authorization and settings updates.
- Red-verification: semantic-fail. See `.tasks/TASK-FT002-001/TASK-FT002-001-S-RED-VERIFY-final-report-code-01.md`.
- Red-verification fix: explicit `LocationDecisionPolicy`, no sticky `previous_suspicious`, stale display preservation, suspicious display update and clean recovery tests.
- Fix gates: `npm run lint`, `npm run typecheck` and `npm test` passed after changes.
- Red-verification R2: pass. Prior semantic findings are resolved and no new semantic blockers were found. See `.tasks/TASK-FT002-001/TASK-FT002-001-S-RED-VERIFY-R2-final-report-code-01.md`.

---
description: Verification evidence for TASK-FT002-003 MapLibre Map UI.
status: draft
---
# TASK-FT002-003 Verification

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- E2E evidence: `tests/e2e/map/map-ui.test.mjs` passed inside `npm test` and covers map-first shell, beams not avatars, status previews, mobile viewport smoke, provider fallback and `verified_location` non-exposure.

## Verdict
- PASS.

## Red Verification
- `TASK-FT002-003-S-RED-VERIFY-final-report-code-01.md`: completed.
- SEMANTIC_VERDICT: semantic-fail.
- Reason: frontend silently owns the `30` marker cap before safe projection and tests assert that behavior, which can mask backend-authoritative viewport limit/order drift required by FT-002.

## Red Verification R2
- `TASK-FT002-003-S-RED-FIX-final-report-code-01.md`: completed.
- `TASK-FT002-003-S-RED-VERIFY-R2-final-report-code-01.md`: completed.
- SEMANTIC_VERDICT: semantic-pass.
- Reason: frontend no longer truncates or reorders marker payloads, overflow is only a non-blocking contract diagnostic, privacy/provider/mobile fallback checks remain aligned with FT-002, ADR-005 and the security contract.

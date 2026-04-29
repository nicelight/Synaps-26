---
description: Verification report for TASK-FT009-003 Family UI.
status: active
---
# TASK-FT009-003 Verification Report

Verdict: PASS for full TASK-FT009-003 acceptance after backend seed and red-fix follow-up.

## Evidence
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS
- `tests/e2e/family/family-ui.test.mjs`: covers creation UI, command payloads, locked founder count, system family display, invite accept/reject, leave lifecycle states and privacy exclusions.
- `tests/integration/family-foundation-seed.test.mjs`: covers `Государство` system family seed SQL, canonical `id` restoration in the upsert shape, replay no-op guard and default `white` family creation.
- `tests/db/verify-db.mjs`: inserts a stale `STATE` conflict row, applies `familyFoundationSeedSql`, asserts the canonical system family row, replays the seed and checks `updated_at` stability.

## Task-Card Item
- `Государство` backend seed acceptance is complete; new MVP family default remains `white`.
- Red verification semantic-fail is resolved for seed determinism/idempotency.

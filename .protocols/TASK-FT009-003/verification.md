---
description: Verification evidence for TASK-FT009-003 Family UI.
status: draft
---
# TASK-FT009-003 Verification

Verdict: PASS for full TASK-FT009-003 task-card acceptance after red-fix follow-up and repeat adversarial verification.

SEMANTIC_VERDICT: pass

Red verification found a seed determinism/idempotency defect: `familyFoundationSeedSql` mutated `updated_at` on every replay and did not restore the canonical `systemFamilySeed.id` on `tag = 'STATE'` conflict. The follow-up changed the seed to a conditional canonical upsert and added regression coverage for stale `STATE` conflict restoration plus replay timestamp stability.

## Gates
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS
- Static privacy/scope grep over `frontend/src/features/family`: PASS, no `navigator.geolocation`, `verified_location`, `latitude`, `longitude`, `location_proof`, `governance`, `congress` or `admin` matches.

## Notes
- Backend system family seed now exists: `familyFoundationSeedSql` upserts `Государство` with `family_type = 'state'`, `color = 'state'`, `state = 'active'`.
- The seed now restores canonical `id` on `tag = 'STATE'` conflict and is a no-op when canonical fields are already present, preserving `updated_at` on replay.
- New MVP family default remains `white`, covered by `tests/integration/family-foundation-seed.test.mjs` and existing family creation defaults.
- No runtime admin/governance/session behavior was added.

## Red Verification R2
- Report: `.tasks/TASK-FT009-003/TASK-FT009-003-S-RED-VERIFY-R2-final-report-code-01.md`.
- Result: PASS. The seed is now deterministic/idempotent: stale `tag = 'STATE'` conflicts restore canonical `systemFamilySeed.id` and semantic values, while repeated replay after canonical state does not churn `updated_at`.
- Family UI regression checks remain PASS for privacy, `operation_id`, exact `5` founder count and no governance/congress/admin scope creep.

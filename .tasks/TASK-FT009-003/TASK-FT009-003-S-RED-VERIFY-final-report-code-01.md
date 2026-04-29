---
description: Adversarial semantic verification report for TASK-FT009-003 Family UI and System Seed.
status: active
---
# TASK-FT009-003 Red Verification Report

SEMANTIC_VERDICT: semantic-fail

## Scope
- Owning slice: `family-foundation`.
- Owning contour: User / Telegram Mini App; seed/bootstrap is backend infrastructure.
- Checked scope: Family UI and System Seed, including FT-009, REQ-014/REQ-021, family contracts, data/security/mutation contracts, state rules, task artifacts and implementation code/tests.

## Finding
- `backend/src/slices/family-foundation/infrastructure/family-foundation-seed.ts:10-18` is not strictly deterministic/idempotent for the `Государство` system family seed. `ON CONFLICT (tag) DO UPDATE ... updated_at = now()` mutates the row on every seed replay, so a repeated seed is not a no-op and can create timestamp churn. The same conflict path also does not restore the canonical `systemFamilySeed.id`, so if a pre-existing `STATE` row has a different id, the seeded system family identity becomes data-history-dependent rather than deterministic.

## Substance Checks
- Founder count: PASS. UI constants and guards use exactly `5` founders and `10` full-mesh pairs (`frontend/src/features/family/family.ts:1-2`, `307-322`), with e2e coverage.
- Frontend location privacy: PASS. Family UI uses injected clients only and sends no coordinates, `verified_location`, location proof or `navigator.geolocation` API; static grep found no forbidden semantic matches in `frontend/src/features/family/**` beyond CSS substrings.
- Injected client / `operation_id`: PASS. Family create, invite answer and leave commands require `operation_id` and call injected client methods only.
- Invite/leave state: PASS for task scope. UI maps pending/accepted/rejected/expired invites and none/requested/cancelled/completed leave states; backend leave lifecycle uses `7` days and blocks early completion.
- Governance/congress/admin creep: PASS for Family UI. No governance, congress or admin UI surface was added under `frontend/src/features/family/**`.
- `Государство` semantics: PARTIAL. Seed row values use name `Государство`, tag `STATE`, `family_type = 'state'`, `color = 'state'`, `state = 'active'`; migration constraints allow only `white|state` type/color and `active|archived` family state.
- New MVP family default: PASS. Domain default remains `white`; seed does not change normal family creation defaults.
- Normal user family creation by seed: PASS. Seed inserts only into `families` and does not create `family_members` or `family_elders`.

## Hidden Assumptions
- Current tests assert seed SQL shape and DB verifier asserts final row presence, but they do not apply the seed twice and assert no row mutation on the second pass.
- Current tests do not simulate a stale/pre-existing `tag = 'STATE'` row with a non-canonical id.

## Cross-Boundary Impact
- Family UI remains inside `family-foundation` frontend scope and does not cross into map/geolocation authority.
- Seed issue is infrastructure/data behavior: repeated deployment/bootstrap can produce non-semantic row updates and non-canonical system family identity if conflicting historical data exists.

## Operational Concern
- Replaying seeds during deploy, CI smoke or local bootstrap can update `updated_at` every time, which weakens idempotency evidence and can confuse drift/audit/debug workflows that rely on timestamps.

## How This Could Still Be Wrong
- If project seed policy allows `updated_at` churn and defines system family identity solely by `tag`, this is a policy concern rather than a product break. No such exception was found in the loaded specs/task card, while the user explicitly requested deterministic/idempotent/safe seed verification.

## Counterproposal
- Make the seed replay stable: either `ON CONFLICT (tag) DO NOTHING` when canonical row exists, or update only when semantic fields differ and intentionally restore/validate canonical id behavior.
- Add a regression test that applies the seed twice and asserts unchanged row fields, including `id`, `family_type`, `color`, `state`, and `updated_at` policy.

## Evidence
- `npm test`: PASS, 88 unit + 129 integration + 41 e2e tests.
- Static checks/read review: `frontend/src/features/family/**`, `backend/src/slices/family-foundation/**`, `backend/src/db/seeds/**`, `tests/e2e/family/**`, `tests/integration/family-foundation-seed.test.mjs`, `tests/db/verify-db.mjs`.

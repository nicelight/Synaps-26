---
description: Repeat adversarial semantic verification report for TASK-FT009-003 after seed red-fix.
status: active
---
# TASK-FT009-003 Red Verification R2 Report

SEMANTIC_VERDICT: pass

## Scope
- Owning slice: `family-foundation`.
- Owning contour: User / Telegram Mini App; system seed/bootstrap remains backend infrastructure.
- Touched layers reviewed: frontend family render/command model, family-foundation seed infrastructure, seed/UI/db regression tests and task verification artifacts.
- Shared extraction: not introduced and not justified; seed remains slice-owned and DB re-export only.

## Prior Finding Recheck
- Prior semantic-fail was valid: the original seed could churn `updated_at` on every replay and leave a non-canonical `id` when an existing row conflicted on `tag = 'STATE'`.
- Current `backend/src/slices/family-foundation/infrastructure/family-foundation-seed.ts` resolves the issue: `ON CONFLICT (tag) DO UPDATE` restores `id`, `name`, `family_type`, `color` and `state` from `EXCLUDED`, and the `WHERE ... IS DISTINCT FROM ...` guard makes replay a no-op once canonical values are present.
- `tests/db/verify-db.mjs` now inserts a stale `STATE` row with non-canonical id, applies the seed, asserts canonical `systemFamilySeed.id`/semantic values, replays the seed and fails if `updated_at` changes.
- `tests/integration/family-foundation-seed.test.mjs` anchors the conditional upsert shape, canonical id restoration and replay no-op policy.

## Substance Checks
- Seed determinism/idempotency: PASS. Repeated replay after canonical state does not churn `updated_at`; conflict on `tag = 'STATE'` restores canonical id and semantic fields.
- System family semantics: PASS. `Государство` is seeded as `family_type = 'state'`, `color = 'state'`, `state = 'active'`, tag `STATE`.
- New MVP family type: PASS. Normal creation still defaults to `white`; seed does not affect normal family defaults.
- Founder count: PASS. UI state and command guard require exactly `5` founders and expose `10` required full-mesh friendship pairs.
- Family UI privacy: PASS. Family UI sends no coordinates, `verified_location`, location proof or browser geolocation; static grep over `frontend/src/features/family` found no forbidden privacy/scope terms.
- `operation_id`: PASS. Create, invite accept/reject, leave request and leave cancel commands require and forward `operation_id` through injected clients.
- Governance/congress/admin scope: PASS. Family UI adds no governance, congress or admin surface; e2e regression covers absence of vote/congress UI text.

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS, including family seed integration tests and family UI e2e tests.
- `npm run db:verify`: PASS on configured PostgreSQL/PostGIS database.
- Static grep over `frontend/src/features/family`: no `navigator.geolocation`, `verified_location`, `latitude`, `longitude`, `location_proof`, `governance`, `congress` or `admin` matches.

## Residual Risks
- The integration seed tests mostly verify SQL shape; the executable stale-conflict/replay behavior is covered by `tests/db/verify-db.mjs`, so environments without configured PostgreSQL would rely on shape tests only.
- No new runtime code was modified during this R2 pass.

## Conclusion
- The semantic defect from R1 is resolved with executable regression evidence.
- No Family UI regression was found for privacy, operation_id, founder count or governance/congress/admin scope.

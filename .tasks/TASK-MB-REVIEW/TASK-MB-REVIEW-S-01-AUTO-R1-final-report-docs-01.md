---
description: Fresh-context architecture review for /autonomous post-PRD-intake gate.
status: final
task_id: TASK-MB-REVIEW
stage_id: S-01-AUTO-R1
---
# TASK-MB-REVIEW S-01-AUTO-R1 Final Report Docs 01

## Summary
- Reviewed `.memory-bank/` and `doc/ARCHITECTURE.md` for architecture readiness before `/prd-to-tasks --all`.
- The core architecture is directionally sound: C1/C2/C3 snapshot exists, MVP is defined as a modular layered monolith, ADR-001/002/003 align with the canonical architecture, contours are explicit, and shared-boundary rules are present.
- Two P1 ownership drifts can mislead broad task generation into creating duplicate or wrongly-owned tasks. They block `/prd-to-tasks --all` until resolved.
- No P0 issue was found.

## Findings

### P1: Admin geo mutations are assigned to conflicting feature/slice locations
References:
- `doc/ARCHITECTURE.md:97-102` states the canonical ownership split: `geo-zones-and-spots` owns geo-domain invariants while `admin-geo-and-roles` owns admin geo mutations and operational UI orchestration.
- `.memory-bank/architecture/slice-boundaries.md:24` says `geo-zones-and-spots` must not own admin UI orchestration.
- `.memory-bank/architecture/slice-boundaries.md:33` says `admin-geo-and-roles` owns admin geo mutations, geo markup UI and location lists.
- `.memory-bank/features/FT-004-geo-zones-and-spots.md:12-15` includes the admin create/edit/disable use case inside FT-004.
- `.memory-bank/features/FT-004-geo-zones-and-spots.md:29-31` lists `/admin/geo/*` and admin geo events as FT-004 verification targets.
- `.memory-bank/features/FT-013-admin-geo-and-roles.md:11-22` also owns admin geo and role/admin operations.
- `doc/EndpointMap.md:240-271` places admin geo commands and admin geo queries under the `geo-zones-and-spots` section rather than the admin slice section.

Impact:
- `/prd-to-tasks --all` can generate duplicate or cross-slice task cards for the same admin geo endpoints under both FT-004 and FT-013.
- It can also generate FT-004 tasks that touch admin contour/presentation/application layers, contradicting the canonical slice boundary and forcing broad multi-slice tasks.

Required fix before broad task generation:
- Keep FT-004 focused on geo-domain invariants, user geo queries and user-visible social/trash spot behavior.
- Move admin geo command/query implementation ownership to FT-013, while stating that those commands call/reuse `geo-zones-and-spots` validation contracts.
- Update `doc/EndpointMap.md` routing or add explicit owner annotations for `/admin/geo/*` so task generation assigns these endpoints to `admin-geo-and-roles` with a dependency on geo-domain validation.

Blocks `/prd-to-tasks --all`: yes, P1.

### P1: Status mutation ownership is ambiguous between onboarding and status-selection
References:
- `doc/ARCHITECTURE.md:81-82` separates `account-and-character-onboarding` as Account/Character/profile/geo consent/starting status and `status-selection` as preset/custom status social intent.
- `.memory-bank/architecture/slice-boundaries.md:21-22` says onboarding owns initial identity/profile/geo consent/initial skill state, while `status-selection` owns `StatusTopic`, `StatusPreset` and current/custom status rules.
- `.memory-bank/contracts/data-model-contract.md:23` assigns `CharacterSocialState`, `StatusTopic` and `StatusPreset` to `status-selection` with a character social read model.
- `doc/EndpointMap.md:122-143` places `POST /characters/me/status` and `GET /status-topics` under `account-and-character-onboarding`.
- `.memory-bank/contracts/mutation-contract.md:20-23` lists `set status` under onboarding mutations.
- `.memory-bank/requirements.md:19` requires starting status during onboarding, while `.memory-bank/requirements.md:24` separately defines custom status gating.

Impact:
- Task generation can put normal status selection and custom-status gating into onboarding instead of `status-selection`.
- The drift can also create duplicate tasks between FT-001 and FT-003 or produce a broad task that crosses identity/onboarding and social-intent domain logic.

Required fix before broad task generation:
- Explicitly distinguish `starting status during onboarding` from `ongoing status selection/update`.
- Either route `POST /characters/me/status` to `status-selection` and let onboarding depend on it for initial completion, or split the contract into an onboarding initial-status command plus a status-selection update command.
- Update `mutation-contract.md` so ongoing `set status` is not owned by onboarding unless it is explicitly the initial onboarding step.

Blocks `/prd-to-tasks --all`: yes, P1.

### P2: Realtime is modeled as both L3 feature and platform technical capability; this is acceptable but should be preserved explicitly during task generation
References:
- `doc/ARCHITECTURE.md:103-118` defines `realtime-sse` as a platform technical capability, not a product vertical slice.
- `.memory-bank/features/FT-016-realtime-sse.md:11-12` states FT-016 is extracted from `EndpointMap` and realtime/NFR sections, not from the PRD's 15-item vertical-slice list.
- `.memory-bank/architecture/slice-boundaries.md:36` gives `realtime-sse` ownership over SSE connection/cursor/topic filtering while forbidding domain business rules.

Impact:
- This does not block task generation because the docs already warn that realtime must not own domain rules.
- Risk remains that generated tasks may treat FT-016 as a product slice unless the task cards mark it as platform/integration capability.

Recommended fix:
- In `/prd-to-tasks` output, mark FT-016 tasks as platform/integration tasks and require source event-producing slices plus payload authorization evidence.

Blocks `/prd-to-tasks --all`: no, P2 only.

### P2: Open architecture decisions affect implementation but can be handled as task-generation constraints
References:
- `doc/ARCHITECTURE.md:355-368` lists open decisions for exact geolocation visibility, moderator/admin chat access, text chat retention, Telegram background location, notification matrix, mini-game definitions and map provider.
- `.memory-bank/contracts/security-and-platform.md:25-39` defines stricter defaults for exact location and moderation/admin access.
- `.memory-bank/spec-backlog.md:21-28` lists detailed DTO/state/UI/notification/admin-search/background-location gaps as P1 before implementing specific feature groups.

Impact:
- These are not blockers to generating task cards if the task generator creates explicit decision/spec tasks or places affected implementation tasks behind dependencies.
- They are blockers to executing affected implementation tasks without the stricter contract defaults or follow-up decisions.

Recommended fix:
- Ensure `/prd-to-tasks --all` emits prerequisite spec/decision tasks for affected feature groups and does not mark implementation tasks `ready` when the required decision is unresolved.

Blocks `/prd-to-tasks --all`: no, provided P1 findings above are fixed and unresolved decisions become dependency tasks.

## Open Questions
- Should `POST /characters/me/status` be a `status-selection` command used by onboarding, or should onboarding have a separate one-time `set initial status` command with all later changes owned by `status-selection`?
- Should `doc/EndpointMap.md` be reorganized by owning slice, by contour, or left as product endpoint groups with explicit `owner_slice` annotations per endpoint?
- For admin geo, should FT-004 expose only validation/domain contract tasks while FT-013 owns all admin presentation/application tasks?
- Should `/prd-to-tasks --all` create decision/spec tasks for `doc/ARCHITECTURE.md:355-368` before feature implementation tasks, or should those be generated only per affected FT?

## Verdict
VERDICT: REJECT

P0/P1 blocker status for `/prd-to-tasks --all`: P1 blockers exist. Broad task generation should not proceed until admin geo ownership and status mutation ownership are clarified in the spec layer.

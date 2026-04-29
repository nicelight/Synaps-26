---
description: Adversarial semantic verification report for TASK-FT005-003 Glade Chat UI.
status: final
---
# TASK-FT005-003 Red Verification Report

## Scope
- Task: `TASK-FT005-003` Glade Chat UI.
- Owning slice: `glade-chat`.
- Contour: User / Telegram Mini App.
- Reviewed layers: frontend presentation/app helpers and e2e tests.
- Runtime code changes: none.

## Inputs Reviewed
- `AGENTS.md` and frontend-skill guide.
- `.protocols/TASK-FT005-003/{context,plan,progress,verification,handoff}.md`.
- `.tasks/TASK-FT005-003/*` implementation and verification reports.
- `.memory-bank/features/FT-005-glade-chat.md`, `.memory-bank/epics/EP-002-local-communication.md`, `IMPL-FT-005`.
- Glade/security contracts: `security-and-platform.md`, `mutation-contract.md`, `api-contract.md`, `data-model-contract.md`, `state-machines-baseline.md`.
- `doc/EndpointMap.md` glade-chat, admin chat-search and realtime sections.
- Changed glade UI/tests: `frontend/src/features/glade-chat/**`, `tests/e2e/glade-chat/glade-chat-ui.test.mjs`.

## Adversarial Checks
- Injected client/context: PASS. UI commands require `GladeChatClient` injection and do not call `fetch`, backend endpoints, auth/session, or globals directly.
- `4096` guard mismatch: PASS. Frontend constant is `4096`, direct send guard rejects `>4096` before client transport, and e2e covers this. Backend domain also uses `4096`.
- Raw media URL leak: PASS. Mock DTO intentionally contains `media_url`, but state/rendering uses only safe badge text; e2e asserts raw URL and sentinel are absent from HTML.
- Media TTL overclaim: PASS with residual caution. UI copy says media is visible for 5 minutes / until backend-provided `media_expires_at`; it does not implement storage/expiry authority or expose raw media URLs.
- Pin limit drift: PASS. Frontend limit is `5`, matches backend/domain/spec, and blocks client-side pin action at `>=5` with `GLADE_PIN_LIMIT_REACHED` feedback.
- Close prompt timing drift: PASS. UI renders backend-provided `closes_at` with 5-minute inactivity copy; it does not invent local lifecycle timers.
- Participant/visibility authorization invented in frontend: PASS. UI displays backend-provided role/count/detail state and returns backend error copy; it does not compute 50 m glade visibility, participant retention, or exact-action location eligibility.
- Direct geolocation: PASS. No `navigator.geolocation`, `verified_location`, `display_location`, or map-provider location authority in changed glade UI.
- Admin search/realtime/auth scope creep: PASS. No admin chat-search endpoint, realtime SSE subscription, auth/session implementation, token storage, or platform scope expansion in changed UI/tests.
- Unsafe error leaks: PASS. Unknown/non-typed errors are collapsed to stable public copy; typed errors expose only known public codes/copy.
- Mobile composer issue: PASS. CSS uses `100svh`, fixed bottom sheet, and `env(safe-area-inset-bottom)`; e2e asserts the mobile safe-area primitives.

## Evidence
- `frontend/src/features/glade-chat/glade-chat.ts:127-135` defines the injected client boundary.
- `frontend/src/features/glade-chat/glade-chat.ts:309-344` validates empty/overlong messages before invoking client transport and maps errors to public feedback.
- `frontend/src/features/glade-chat/glade-chat.ts:346-391` keeps pin and close-prompt operations inside injected client commands.
- `frontend/src/features/glade-chat/glade-chat.ts:393-429` renders escaped HTML and mobile safe-area CSS without raw media URL rendering.
- `frontend/src/features/glade-chat/glade-chat.ts:548-576` contains the raw media URL sentinel only in mock DTO input; `toMessageViewModel` ignores it.
- `tests/e2e/glade-chat/glade-chat-ui.test.mjs:37-126` covers injected first-message flow, `4096` guard, and no raw media URL leak.
- `tests/e2e/glade-chat/glade-chat-ui.test.mjs:128-192` covers pin limit, close prompt payload, collapse/reopen marker, and mobile composer CSS.
- Targeted command: `node --test "tests/e2e/glade-chat/glade-chat-ui.test.mjs"` passed 7/7.

## Findings
- No semantic-fail findings found.

## Residual Risks
- This task remains a frontend contract/render model only. Backend auth/session, persistence, media upload/expiry enforcement, admin search and realtime transport remain intentionally out of scope and must not be inferred as implemented.
- Media expiry display trusts backend-provided message DTOs; it does not locally prove that expired media was removed server-side.

## SEMANTIC_VERDICT
- pass

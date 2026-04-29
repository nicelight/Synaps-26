---
description: Adversarial semantic verification report for TASK-FT008-003 Friendship UI And Admin Removal Hook.
status: final
---
# TASK-FT008-003 Red Verification Report

## Semantic Verdict
- `semantic-fail`

## Owning Boundary
- Slice: `friendship`.
- Contour: User Telegram Mini App; admin removal must remain contract-only and disabled until backend/admin foundation exists.
- Touched layers reviewed: frontend presentation/app helpers and e2e/static tests.
- Shared extraction: not introduced and not needed.

## Findings
1. High: admin removal hook is enableable before backend/admin foundation exists.
   - Evidence: `frontend/src/features/friendship/friendship.ts:336-354` enables the hook when `role` is `role_admin|super_admin` and `backendEnabled` is true; `removeFriendViaAdminHook()` then calls the injected removal client at `frontend/src/features/friendship/friendship.ts:357-384`.
   - Why this is wrong: task context and plan require admin removal to be disabled until backend/admin foundation exists. The current implementation makes enablement a caller-provided frontend flag rather than an impossible state for this task. That creates unsafe role trust and allows future wiring to activate `/api/v1/friends/{friend_character_id}/remove` without audited admin foundation/RBAC being present.
   - Contract impact: conflicts with deny-by-default RBAC and audited admin action expectations in `.memory-bank/contracts/security-and-platform.md`, plus EndpointMap's `premium/admin` mutation requiring `operation_id` and backend authorization.

2. Medium: locked CTA can be bypassed through the exported command helper.
   - Evidence: `startFriendshipHandshake()` only checks `operationId` and non-empty `chatId` at `frontend/src/features/friendship/friendship.ts:280-309`; it does not require the backend-derived `progress_unlocked` state or `eligible_chat_id` from the rendered state. A caller can pass `progress.chat_id` from a locked progress DTO and still invoke `client.createFriendshipRequest()`.
   - Why this is wrong: backend must remain authoritative, but the frontend task specifically implemented locked/unlocked CTA semantics. The helper gives app wiring a disciplined-looking path around the locked CTA and tests do not cover a locked-state helper call.
   - Contract impact: backend should still reject with `FRIENDSHIP_PROGRESS_INSUFFICIENT`, so this is not a direct data-integrity break, but it is a semantic UI contract hole and can cause invalid mutations/noisy idempotency records.

## Checks That Passed
- No direct browser geolocation implementation found.
- No raw latitude/longitude, exact distance proof inputs or `verified_location` payload exposure found in UI render or tests.
- Handshake distance/freshness are presented as backend decision copy, not computed from coordinates in frontend.
- Request and confirm command payloads require `operation_id` in the exported contract and tests.
- No auth/session storage, localStorage bearer token, Telegram initData handling or session scope creep found.
- Non-premium removal is denied in rendered state and tested while hook is disabled.
- Mobile basics are present: `100svh`, safe-area bottom padding and sticky bottom CTA.

## Hidden Assumptions
- The frontend assumes injected clients always point to backend endpoints with correct auth/RBAC. That is acceptable only if frontend helpers do not create enablement paths before the backend/admin foundation exists.
- The UI assumes `progress.unlocked`, `button_state` and `eligible_chat_id` are backend-derived and trustworthy. It should not derive eligibility from message counts, and currently does not.

## Cross-Boundary Impact
- The admin hook crosses from User contour UI into admin/premium removal semantics. Because backend/admin foundation is absent, runtime enablement should be impossible in this task, not merely discouraged by copy/tests.
- Invalid locked-state helper calls can cross the UI/backend boundary as mutation attempts even when the visible CTA is disabled.

## How This Could Still Be Wrong
- A future integration may pass `adminRemovalBackendEnabled: true` based on local config or client role state and accidentally activate admin removal before audited admin/RBAC backend work is complete.
- A UI event handler may call `startFriendshipHandshake()` using `progress.chat_id` rather than `state.progress.eligibleChatId`, bypassing the intended disabled CTA behavior.

## Counterproposal
- Keep `createFriendshipAdminRemovalHook()` hard-disabled for `TASK-FT008-003`; remove or ignore frontend `backendEnabled` enablement until a dedicated backend/admin task introduces audited RBAC foundation and tests.
- Change `startFriendshipHandshake()` to accept a backend-derived eligibility token/state or `eligibleChatId` only, and add a regression test that a locked progress state cannot call `createFriendshipRequest()`.

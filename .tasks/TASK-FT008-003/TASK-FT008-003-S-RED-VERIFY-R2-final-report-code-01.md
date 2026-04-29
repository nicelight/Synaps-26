---
description: Repeat adversarial semantic verification report after TASK-FT008-003 red-fix.
status: final
---
# TASK-FT008-003 Red Verification R2 Report

## Semantic Verdict
- `pass`

## Scope Reviewed
- Slice: `friendship`.
- Contour: User Telegram Mini App; admin removal remains contract-only and disabled until backend/admin foundation exists.
- Reviewed artifacts: prior red report, red-fix report, `.protocols/TASK-FT008-003/verification.md`, `frontend/src/features/friendship/**`, `tests/e2e/friendship/**`, FT-008 specs and security/API/mutation contracts.
- Runtime code changes in this pass: none.

## Adversarial Checks
1. Admin removal hook cannot be enabled by frontend input: PASS.
   - Evidence: `createFriendshipAdminRemovalHook()` always returns `enabled: false` and `backendEnabled: false`, even when caller passes `backendEnabled: true`.
   - `removeFriendViaAdminHook()` returns `ADMIN_REMOVAL_DISABLED` before calling the injected admin removal client when the hook is disabled.
   - Regression coverage: `admin removal hook ignores frontend backendEnabled bypass while backend foundation is absent`.

2. Handshake requires unlocked UI/contract token, not raw `chatId`: PASS.
   - Evidence: `startFriendshipHandshake()` accepts `unlock: FriendshipHandshakeUnlockToken | null` and uses only `command.unlock.chatId` after `isValidFriendshipHandshakeUnlock()` succeeds.
   - `createFriendshipHandshakeUnlockToken()` returns a branded token only from state where CTA is enabled, state is `progress_unlocked`, progress is unlocked and `eligibleChatId` exists.
   - Forged plain objects and locked-state raw `chatId` bypass attempts are rejected before the injected request client is called.
   - Regression coverage: `locked friendship progress cannot bypass CTA by passing chat_id directly`.

3. No new `operation_id` drift: PASS.
   - Request, confirm and removal contracts still expose and require `operation_id`.
   - Successful request/confirm helper payloads include only the expected operation metadata and contract fields.

4. No new location drift: PASS.
   - UI copy keeps handshake distance/freshness as backend decisions and does not collect browser geolocation.
   - No raw `latitude`, `longitude`, `display_location` or `verified_location` payload exposure was found in friendship UI state/render/tests beyond safe explanatory copy naming backend verified-location authority.

5. No new auth drift: PASS.
   - No auth/session storage, Telegram `initData`, bearer token, `localStorage` or `sessionStorage` handling was introduced in the friendship UI surface.

6. No new premium/admin drift: PASS.
   - Non-premium self-remove remains disabled in the view model.
   - Admin hook remains role-diagnostic only and deny-by-default; frontend role/backend flags cannot activate runtime admin removal.

## Gates
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Residual Risk
- Backend/admin removal foundation is still absent by design. Future work that implements `/api/v1/friends/{friend_character_id}/remove` must add audited backend RBAC, operation idempotency and dedicated tests before any UI hook can be enabled.

## Final SEMANTIC_VERDICT
- `pass`

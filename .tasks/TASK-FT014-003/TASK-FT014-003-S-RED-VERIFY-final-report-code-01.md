---
description: Adversarial semantic verification report for TASK-FT014-003.
status: active
---
# TASK-FT014-003 Red Verification Report

## SEMANTIC_VERDICT
- semantic-fail

## Top Substance Risks
- `frontend/src/features/mini-games/mini-game-room.ts:74-76`, `frontend/src/features/mini-games/mini-game-room.ts:246-258`, `frontend/src/features/mini-games/mini-game-room.ts:429-435`: UI command contract drifts from normative `doc/EndpointMap.md:640-642`. `start` is modeled as returning `MiniGameRoomResponse` instead of `MiniGameSessionResponse`, and `cancel` is modeled as `/api/v1/mini-games/rooms/{room_id}/cancel` with `roomId`, while the endpoint map defines `POST /mini-games/sessions/{session_id}/cancel`, `CancelMiniGameSessionRequest`, `MiniGameSessionResponse`.
- `tests/e2e/mini-games/mini-game-ui.test.mjs:69`, `tests/e2e/mini-games/mini-game-ui.test.mjs:93-110`: tests reinforce the wrong cancel/start surface instead of detecting the contract mismatch. This creates false confidence while the UI integration would call a non-normative cancel endpoint.

## Hostile Checklist Findings
- Restricted trust warning does not block participation: PASS. Self/opponent warnings are rendered and actions stay enabled for the covered waiting-room cases.
- Warning missing for self/opponent: PASS for restricted cases covered by `safeMockMiniGameRoom` and e2e assertions.
- UI exposes gameplay/rewards/resources: PASS. No `reward`, `dataset`, `score`, `inventory` or `gameplay` fields found in changed mini-game frontend source.
- Direct geolocation/browser APIs: PASS. No `navigator.geolocation`, `localStorage`, `sessionStorage`, `document.cookie`, `initData` or auth/session assumptions found in changed mini-game frontend source.
- Unsafe error leaks: no direct error rendering path was introduced in this task.
- Mobile layout risks: acceptable for current static surface; uses `100svh`, safe-area padding and fixed bottom action zone. Residual risk remains around multiple horizontal actions in narrow WebViews, but not a semantic blocker.
- Scope creep: mostly contained to frontend presentation/UI model and e2e tests.

## Hidden Assumptions
- The UI assumes room-level cancellation, but the normative API contract makes cancellation session-level.
- The UI assumes `startRoom` can be treated like a room response, but the normative contract returns session state.
- The tests assume an injected client shape is enough to prove contract correctness; they do not compare against `EndpointMap` paths/DTO response types.

## Cross-Boundary Impact
- User contour frontend now advertises action contracts that do not match the backend/API boundary source of truth. This can break future presentation integration, generated clients or contract tests once real HTTP wiring is added.
- The mismatch is especially risky because `TASK-FT014-003` is marked done and verified PASS, so downstream mini-game UI/API integration could inherit the wrong route.

## Architecture Concerns
- Owning slice is still `local-minigame-foundation`; contour is User / Telegram Mini App; touched layer is frontend presentation/UI model plus tests.
- No unjustified `shared` extraction was introduced.
- The concern is not overengineering; it is spec/API boundary drift.

## State/Data Consistency Concerns
- The UI conflates room and session lifecycle at the command boundary. `MiniGameRoom` state and `MiniGameSession` state are separate foundation objects in FT-014/data-model specs; canceling a session via room id risks incorrect lifecycle semantics.

## Operational Concerns
- Quality gates passed: `npm run lint`, `npm run typecheck`, `npm test`.
- Passing tests are insufficient because the e2e layer asserts the wrong command contract instead of validating the normative endpoint map.

## Future Maintenance Cost
- If left as-is, follow-up HTTP/client integration must either preserve a non-normative route for compatibility or rewrite UI/tests later. The longer this remains done, the more likely the wrong route becomes copied into docs or adapters.

## How This Could Still Be Wrong
- If an approved later spec intentionally replaced `doc/EndpointMap.md` with room-level cancel and room response for start, this finding would downgrade to documented spec drift. I found no such update in loaded FT-014 specs/contracts/protocol artifacts.

## Counterproposal / Escalation Path
- Reopen or follow up `TASK-FT014-003` to align frontend mini-game action contracts with `doc/EndpointMap.md`: model `start` as `MiniGameSessionResponse`, model cancel as `/api/v1/mini-games/sessions/{session_id}/cancel`, and update e2e assertions to catch endpoint/DTO drift.
- If backend lifecycle contract is intentionally room-level, update `doc/EndpointMap.md`, FT-014 plan and relevant tests first, then rerun verify/red-verify.

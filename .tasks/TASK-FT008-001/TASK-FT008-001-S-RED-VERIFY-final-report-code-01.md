---
description: Adversarial semantic verification report for TASK-FT008-001 Friendship Progress.
status: active
---
# TASK-FT008-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail.

## Top Substance Risks
- `backend/src/slices/friendship/application/friendship-progress-service.ts` has `gladeMessageToFriendshipProgressInput()` that unconditionally maps any glade message to `conversationKind: "public_glade"`.
- FT-008 requires progress to count only messages in the same public glade chat.
- FT-005 allows glade chats to become private/non-public, and the security contract treats private glade content as participant-only.
- Therefore, a privatized glade chat message adapted through this boundary can be counted toward friendship progress even though it is no longer public glade progress.

## Hostile Hypotheses Checked
- Counters combined across chats: not found. Domain groups counts by `chatId` and unlocks only per-chat.
- Non-public/private messages counted: found for private/non-public glade messages because the adapter has no public/private input and always emits `public_glade`.
- Duplicate message id handling: same-author duplicate ids are deduped per chat/side. Cross-author reuse of the same `messageId` is not rejected, but this is a secondary hardening gap if upstream message ids are globally unique.
- Self-friend pair: not found. Domain rejects identical character ids with `FRIENDSHIP_PAIR_INVALID`.
- Directionality errors: not found. The pair is counted by explicit first/second ids and produces symmetric eligibility when caller swaps pair order.
- Progress unlock before both reach `10`: not found for public inputs. Unlock requires both per-chat counts to meet threshold.
- Cross-slice mutation: not found. Friendship consumes a reader/adapted inputs and does not mutate glade-chat state.
- Persistence claims: not found. Implementation remains domain/application in-memory contract only.
- UI/handshake scope creep: not found. Handshake, UI, endpoints and persistence remain out of scope.

## Cross-Boundary Impact
- The boundary between `glade-chat` and `friendship` is semantically under-specified in code: it carries `chatId`, `messageId`, `authorCharacterId` and timestamp, but not whether the glade chat was public at message time.
- This turns an FT-008 domain invariant into an unstated upstream assumption, which is unsafe because the provided adapter makes the unsafe default.

## Architectural Concerns
- Owning slice remains correct: `friendship` owns progress evaluation and does not mutate `glade-chat`.
- The issue is not broad architecture drift; it is a boundary contract defect. The adapter should require explicit public-glade eligibility from the glade-chat read model/event context instead of assuming it.

## State/Data Consistency Concerns
- If a chat becomes private after initial public progress, current inputs cannot distinguish public-at-send-time messages from private-at-send-time messages.
- This can create false positive progress and later establish a friendship from private/non-public conversation evidence.

## Operational Concerns
- Existing tests pass but give false confidence because they cover private whisper, district and congress exclusions, not private glade exclusion.
- No persistence was added, so there is no migration or durable state corruption yet; the risk is in the exported contract before persistence/endpoint integration.

## Future Maintenance Cost
- If left as-is, later persistence/API tasks may build readers around the current adapter and bake in the wrong assumption that all glade messages are public progress inputs.

## How This Could Still Be Wrong
- If product later decides that messages sent before glade privatization continue to count, the implementation still needs message-time visibility state to distinguish pre-private public messages from post-private private messages.
- If FT-005 private mode is out of MVP implementation scope for this wave, the adapter is still misleading because it encodes a public-state claim it does not verify.

## Counterproposal / Escalation Path
- Keep runtime code unchanged in this red-verify pass.
- Follow-up fix should change `gladeMessageToFriendshipProgressInput()` or the reader contract to require an explicit `isPublicGlade` / `conversationKind` value derived from glade-chat state at message time.
- Add a test proving private/non-public glade messages do not count toward FT-008 progress.
- Consider rejecting cross-author duplicate `messageId` within the same chat as a defensive invariant if upstream message ids are intended to be unique per message.

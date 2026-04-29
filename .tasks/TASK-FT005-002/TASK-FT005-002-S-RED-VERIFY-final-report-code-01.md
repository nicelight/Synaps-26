# TASK-FT005-002 S-RED-VERIFY Final Report Code 01

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail

## Finding
- High: `backend/src/slices/glade-chat/application/glade-chat-events.ts:160` allows case-granted delivery on the normal `glade:{chat_id}` topic when `caseGrantedGladeChatIds` contains the chat id. This bypasses the security contract requirement that moderator/admin topics include case/grant/break-glass scope id and expiry, and the contract's `glade_chat.*` topic set explicitly includes `admin:case:{case_id}` for staff access. The corresponding test at `tests/integration/contracts/events/glade-chat-events-contract.test.mjs:120` locks in the wrong behavior by approving a `moderator` subscriber on `glade:glade-1` without role, grant id, grant expiry, or `admin:case:{case_id}` topic.

## Substance Risks Checked
- Idempotency hash: no mutable participant/state/revision context is included in the request hash; no semantic break found there.
- First-message join/activation: sender join and active result are narrow but aligned with this task's draft command scope.
- Close prompt timing: `5 minutes` prompt and `1 minute` close semantics match the task/spec.
- Media TTL: outbox builder emits TTL metadata and no media URL; no direct TTL leakage found in the builder path.
- Pin limit: enforced per character/player at `5`; no global-limit drift found.
- Event payload safety: recursive forbidden-field checks exist; no direct producer leak found, but nested allowlisting remains coarse and should be revisited with serializer schemas.
- Scope creep: no persistence, UI, admin search, or realtime transport implementation was added.

## Hidden Assumptions
- `caseGrantedGladeChatIds` is treated as already-authorized scope, but the helper/test do not carry the evidence required by the contract: actor role, reason/grant id, case id, time window, expiry, and audit scope.
- The same `glade:{chat_id}` topic is used for participant/public glade delivery and staff case delivery, making future SSE wiring likely to replay staff-authorized content on the wrong topic boundary.

## Cross-Boundary Impact
- Affects `glade-chat` event producer contracts and future `realtime-sse` topic filtering.
- Risks weakening `moderation-and-safety` case-bound access by encoding broad staff delivery as a chat-topic concern instead of a case/grant-scoped delivery concern.

## Architectural Concerns
- The owning slice remains correct (`glade-chat`), but staff authorization semantics belong to security/platform and moderation case grants. The current helper collapses those boundaries into a boolean/id-list check.
- No shared extraction issue was found beyond the existing platform outbox helper.

## State/Data Consistency Concerns
- No durable state mutation was introduced, so no persistence consistency defect was found.
- The topic authorization drift can still create future replay inconsistency: a case-granted staff view may be indistinguishable from normal glade subscription replay.

## Operational Concerns
- Future audit and incident review would not be able to prove staff access scope from the topic key alone because `glade:{chat_id}` lacks case/grant/break-glass scope and expiry.
- Cursor replay authorization in FT-016 could accidentally reuse this helper and serve historical events through an over-broad topic.

## Future Maintenance Cost
- If left as-is, FT-016/realtime work must either special-case around this helper or inherit the wrong authorization model.
- Tests currently make the wrong behavior look intentional, increasing the chance that later agents preserve it.

## How This Could Still Be Wrong
- If the intended design is that `caseGrantedGladeChatIds` is only produced after a fully audited grant check, the helper name partially reflects that. However, the contract still requires moderator/admin topics to include scope id and expiry, and the test demonstrates delivery on `glade:{chat_id}` rather than `admin:case:{case_id}`.

## Counterproposal / Escalation Path
- Change staff/case delivery checks to require an explicit `admin:case:{case_id}` or equivalent case/grant-scoped topic context with grant id, role/permission, bounded chat scope and expiry.
- Keep `glade:{chat_id}` for participant and public glade-visible delivery only.
- Add negative tests proving staff without valid case/grant topic and expiry cannot receive chat content, and that normal glade topics do not double as staff case topics.

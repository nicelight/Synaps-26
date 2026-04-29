import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const admin = { accountId: "acc-admin", characterId: "char-admin", roles: ["admin"] };
const moderator = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

test("whisper admin search adapter uses common audited broad-search foundation", async () => {
  const repository = backend.createWhisperAdminChatSearchRepository([
    whisperMessage({ messageId: "whisper-before", body: "context before", createdAt: "2026-04-29T10:00:00.000Z" }),
    whisperMessage({ messageId: "whisper-match", body: "private NEEDLE for safety", createdAt: "2026-04-29T10:01:00.000Z" }),
    whisperMessage({ messageId: "whisper-media", messageType: "media", body: null, mediaId: "media-1", createdAt: "2026-04-29T10:02:00.000Z", expiresAt: "2026-04-29T10:07:00.000Z" })
  ]);

  const result = await backend.searchAdminChatMessages({
    actor: admin,
    query: { reason_code: "safety_investigation", q: "needle", chat_type: "whisper" },
    repository,
    now,
    traceId: "trace-whisper-admin-search"
  });

  assert.deepEqual(result.response.chat_types, ["whisper"]);
  assert.equal(result.response.matches.length, 1);
  assert.equal(result.response.matches[0].match.conversation_type, "whisper");
  assert.equal(result.response.matches[0].match.conversation_id, "whisper-case-1");
  assert.equal(result.response.matches[0].match.body, "private NEEDLE for safety");
  assert.equal(result.response.matches[0].context_after[0].media.expired, true);
  assert.equal(result.response.matches[0].context_after[0].media.media_url, undefined);
  assert.equal(result.response.matches[0].context_after[0].preview_text, null);
  assert.equal(result.response.matches[0].match.verified_location, undefined);
  assert.equal(result.response.matches[0].match.telegramInitData, undefined);
  assert.equal(result.auditEventDrafts[0].auditType, "admin.chat_search_performed");
  assert.equal(result.auditEventDrafts[0].payload.chat_types[0], "whisper");
  assert.equal(result.auditEventDrafts[0].payload.q, undefined);
  assert.equal(result.auditEventDrafts[0].payload.body, undefined);
});

test("moderator broad whisper search is denied while case-grant context is allowed", async () => {
  const repository = backend.createWhisperAdminChatSearchRepository([
    whisperMessage({ messageId: "whisper-search-denied", body: "needle denied", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);
  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: moderator, query: { reason_code: "safety_investigation", q: "needle", chat_type: "whisper" }, repository, now }),
    { code: "ADMIN_ONLY" }
  );

  const report = backend.createReport({
    reportId: "report-whisper",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    reasonCode: "harassment",
    description: "reported whisper",
    conversationType: "whisper",
    conversationId: "whisper-case-1",
    messageId: "whisper-case-message",
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-whisper",
    report,
    actorAccountId: moderator.accountId,
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "whisper",
    conversationIds: ["whisper-case-1"],
    participantIds: ["char-reporter", "char-target"],
    messageFrom: new Date("2026-04-29T09:00:00.000Z"),
    messageTo: new Date("2026-04-29T11:00:00.000Z"),
    now
  });
  const adapter = backend.createWhisperModerationContextMessagesAdapter([
    whisperMessage({ messageId: "whisper-case-message", body: "case context", createdAt: "2026-04-29T10:00:00.000Z" }),
    whisperMessage({ whisperId: "whisper-other", messageId: "whisper-other", body: "outside context", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);

  const allowed = await backend.readModerationContextMessages({
    actor: moderator,
    report,
    grant,
    conversationType: "whisper",
    conversationId: "whisper-case-1",
    adapters: [adapter],
    now
  });
  assert.deepEqual(allowed.response.messages.map((item) => item.message_id), ["whisper-case-message"]);
  assert.equal(allowed.response.messages[0].body, "case context");
  assert.equal(allowed.response.messages[0].verified_location, undefined);
  assert.equal(allowed.auditEventDrafts[0].payload.result_count, 1);
  assert.equal(allowed.auditEventDrafts[0].payload.body, undefined);

  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report, grant, conversationType: "whisper", conversationId: "whisper-other", adapters: [adapter], now }),
    { code: "CASE_GRANT_SCOPE_DENIED" }
  );
});

test("normal users remain participant-only for whisper content", () => {
  const whisper = backend.createWhisperChatSummary({
    whisperId: "whisper-private",
    requesterCharacterId: "char-a",
    targetCharacterId: "char-b"
  });

  assert.equal(backend.canAccessWhisperContent({ viewerCharacterId: "char-a", whisper }), true);
  assert.equal(backend.canAccessWhisperContent({ viewerCharacterId: "char-outsider", whisper }), false);
});

function whisperMessage(input) {
  return {
    whisperId: input.whisperId ?? "whisper-case-1",
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId ?? "char-author",
    authorPublicNickname: input.authorPublicNickname ?? "Whisper Author",
    messageType: input.messageType ?? "text",
    body: input.body,
    media: input.messageType === "media" ? { mediaId: input.mediaId ?? "media", mediaType: "image" } : null,
    createdAt: new Date(input.createdAt),
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    retainedByHold: input.retainedByHold ?? false,
    physicallyDeleted: input.physicallyDeleted ?? false,
    verifiedLocation: { latitude: 55.75, longitude: 37.61 },
    telegramInitData: "secret"
  };
}

import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const admin = { accountId: "acc-admin", characterId: "char-admin", roles: ["admin"] };
const moderator = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

test("district admin search adapter uses common audited broad-search foundation", async () => {
  const repository = backend.createDistrictAdminChatSearchRepository([
    districtMessage({ messageId: "district-before", body: "context before", createdAt: "2026-04-29T10:00:00.000Z" }),
    districtMessage({ messageId: "district-match", body: "District NEEDLE for safety", createdAt: "2026-04-29T10:01:00.000Z" }),
    districtMessage({ messageId: "district-deleted", body: "needle deleted", createdAt: "2026-04-29T10:02:00.000Z", physicallyDeleted: true })
  ]);

  const result = await backend.searchAdminChatMessages({
    actor: admin,
    query: { reason_code: "safety_investigation", q: "needle", chat_type: "district" },
    repository,
    now,
    traceId: "trace-district-admin-search"
  });

  assert.deepEqual(result.response.chat_types, ["district"]);
  assert.deepEqual(result.response.matches.map((item) => item.match.message_id), ["district-match"]);
  assert.equal(result.response.matches[0].match.conversation_type, "district");
  assert.equal(result.response.matches[0].match.conversation_id, "district-chat-1");
  assert.equal(result.response.matches[0].match.body, "District NEEDLE for safety");
  assert.equal(result.response.matches[0].match.verified_location, undefined);
  assert.equal(result.response.matches[0].match.telegramInitData, undefined);
  assert.equal(result.auditEventDrafts[0].auditType, "admin.chat_search_performed");
  assert.equal(result.auditEventDrafts[0].payload.chat_types[0], "district");
  assert.equal(result.auditEventDrafts[0].payload.q, undefined);
  assert.equal(result.auditEventDrafts[0].payload.query_hash, undefined);
  assert.equal(result.auditEventDrafts[0].payload.body, undefined);
});

test("moderator broad district search is denied while case-grant context is allowed", async () => {
  const repository = backend.createDistrictAdminChatSearchRepository([
    districtMessage({ messageId: "district-search-denied", body: "needle denied", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);
  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: moderator, query: { reason_code: "safety_investigation", q: "needle", chat_type: "district" }, repository, now }),
    { code: "ADMIN_ONLY" }
  );

  const report = backend.createReport({
    reportId: "report-district",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    reasonCode: "harassment",
    description: "reported district message",
    conversationType: "district",
    conversationId: "district-chat-1",
    messageId: "district-case-message",
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-district",
    report,
    actorAccountId: moderator.accountId,
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "district",
    conversationIds: ["district-chat-1"],
    participantIds: ["char-reporter", "char-target"],
    messageFrom: new Date("2026-04-29T09:00:00.000Z"),
    messageTo: new Date("2026-04-29T11:00:00.000Z"),
    now
  });
  const adapter = backend.createDistrictModerationContextMessagesAdapter([
    districtMessage({ messageId: "district-case-message", body: "case district context", createdAt: "2026-04-29T10:00:00.000Z" }),
    districtMessage({ chatId: "district-other", messageId: "district-other", body: "outside context", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);

  const allowed = await backend.readModerationContextMessages({
    actor: moderator,
    report,
    grant,
    conversationType: "district",
    conversationId: "district-chat-1",
    adapters: [adapter],
    now
  });
  assert.deepEqual(allowed.response.messages.map((item) => item.message_id), ["district-case-message"]);
  assert.equal(allowed.response.messages[0].body, "case district context");
  assert.equal(allowed.response.messages[0].verified_location, undefined);
  assert.equal(allowed.auditEventDrafts[0].payload.result_count, 1);
  assert.equal(allowed.auditEventDrafts[0].payload.body, undefined);

  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report, grant, conversationType: "district", conversationId: "district-other", adapters: [adapter], now }),
    { code: "CASE_GRANT_SCOPE_DENIED" }
  );
});

function districtMessage(input) {
  return {
    districtId: input.districtId ?? "district-1",
    chatId: input.chatId ?? "district-chat-1",
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId ?? "char-author",
    authorPublicNickname: input.authorPublicNickname ?? "District Author",
    messageType: "text",
    body: input.body,
    createdAt: new Date(input.createdAt),
    deletedForUsers: input.deletedForUsers ?? false,
    retainedByHold: input.retainedByHold ?? false,
    physicallyDeleted: input.physicallyDeleted ?? false,
    verifiedLocation: { latitude: 55.75, longitude: 37.61 },
    telegramInitData: "secret"
  };
}

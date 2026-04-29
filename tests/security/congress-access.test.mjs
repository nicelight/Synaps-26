import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const admin = { accountId: "acc-admin", characterId: "char-admin", roles: ["admin"] };
const moderator = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };
const elderCharacterId = "char-elder";
const family = { familyId: "family-congress", state: "active" };
const member = { familyId: family.familyId, characterId: elderCharacterId, state: "active" };
const elder = { familyId: family.familyId, characterId: elderCharacterId, state: "active" };
const chat = backend.createPersistentCongressChat({ chatId: "congress-case", family, createdAt: new Date("2026-04-29T10:00:00.000Z") });

test("congress admin search adapter uses common search constraints and redaction", async () => {
  const repository = backend.createCongressAdminChatSearchRepository([
    congressMessage({ messageId: "congress-before", body: "context before", createdAt: "2026-04-29T10:00:00.000Z" }),
    congressMessage({ messageId: "congress-match", body: "Congress NEEDLE for audit", createdAt: "2026-04-29T10:01:00.000Z" }),
    congressMessage({ messageId: "congress-deleted", body: "needle deleted", createdAt: "2026-04-29T10:02:00.000Z", physicallyDeleted: true })
  ]);

  const result = await backend.searchAdminChatMessages({
    actor: admin,
    query: { reason_code: "safety_investigation", q: "needle", chat_type: "congress" },
    repository,
    now,
    traceId: "trace-congress-admin-search"
  });

  assert.deepEqual(result.response.chat_types, ["congress"]);
  assert.deepEqual(result.response.matches.map((item) => item.match.message_id), ["congress-match"]);
  assert.equal(result.response.matches[0].match.conversation_type, "congress");
  assert.equal(result.response.matches[0].match.conversation_id, chat.chatId);
  assert.equal(result.response.matches[0].match.body, "Congress NEEDLE for audit");
  assert.equal(result.response.matches[0].match.verified_location, undefined);
  assert.equal(result.response.matches[0].match.telegramInitData, undefined);
  assert.equal(result.auditEventDrafts[0].payload.chat_types[0], "congress");
  assert.equal(result.auditEventDrafts[0].payload.q, undefined);
  assert.equal(result.auditEventDrafts[0].payload.query_hash, undefined);
  assert.equal(result.auditEventDrafts[0].payload.body, undefined);
});

test("moderator broad congress search is denied while case-grant context is allowed", async () => {
  const repository = backend.createCongressAdminChatSearchRepository([
    congressMessage({ messageId: "congress-search-denied", body: "needle", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);
  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: moderator, query: { reason_code: "safety_investigation", q: "needle", chat_type: "congress" }, repository, now }),
    { code: "ADMIN_ONLY" }
  );

  const report = backend.createReport({
    reportId: "report-congress",
    reporterCharacterId: "char-reporter",
    targetCharacterId: elderCharacterId,
    reasonCode: "harassment",
    description: "reported congress message",
    conversationType: "congress",
    conversationId: chat.chatId,
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-congress",
    report,
    actorAccountId: moderator.accountId,
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "congress",
    conversationIds: [chat.chatId],
    participantIds: ["char-reporter", elderCharacterId],
    messageFrom: new Date("2026-04-29T09:00:00.000Z"),
    messageTo: new Date("2026-04-29T11:00:00.000Z"),
    now
  });
  const adapter = backend.createCongressModerationContextMessagesAdapter([
    congressMessage({ messageId: "congress-case-in", body: "case congress body", createdAt: "2026-04-29T10:00:00.000Z" }),
    congressMessage({ chatId: "congress-other", messageId: "congress-case-out", body: "outside", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);

  const allowed = await backend.readModerationContextMessages({
    actor: moderator,
    report,
    grant,
    conversationType: "congress",
    conversationId: chat.chatId,
    adapters: [adapter],
    now
  });
  assert.deepEqual(allowed.response.messages.map((item) => item.message_id), ["congress-case-in"]);
  assert.equal(allowed.response.messages[0].body, "case congress body");
  assert.equal(allowed.response.messages[0].verified_location, undefined);
  assert.equal(allowed.auditEventDrafts[0].payload.result_count, 1);
  assert.equal(allowed.auditEventDrafts[0].payload.body, undefined);

  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report, grant, conversationType: "congress", conversationId: "congress-other", adapters: [adapter], now }),
    { code: "CASE_GRANT_SCOPE_DENIED" }
  );
});

test("normal congress elder access stays member-only and has no public bypass", () => {
  const messages = [congressMessage({ messageId: "congress-normal", body: "elder body", createdAt: "2026-04-29T10:00:00.000Z" })];

  const visible = backend.readCongressMessages({ actorCharacterId: elderCharacterId, access: { family, member, elder }, messages });
  assert.deepEqual(visible.map((message) => message.messageId), ["congress-normal"]);

  assert.throws(
    () => backend.readCongressMessages({ actorCharacterId: "char-non-member", access: { family, member: null, elder: null }, messages }),
    { code: "FAMILY_MEMBERSHIP_REQUIRED" }
  );
});

function congressMessage(input) {
  return {
    familyId: family.familyId,
    chatId: input.chatId ?? chat.chatId,
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId ?? elderCharacterId,
    authorPublicNickname: input.authorPublicNickname ?? "Congress Elder",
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

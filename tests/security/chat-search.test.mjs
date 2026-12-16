import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const frontendAdmin = await import(pathToFileURL(path.join(root, "dist/frontend-admin/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const admin = { accountId: "acc-admin", characterId: "char-admin", roles: ["admin"] };
const moderator = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

test("admin chat search validates reason query and admin-only RBAC", async () => {
  const repository = backend.createInMemoryAdminChatSearchRepository([]);

  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: moderator, query: { reason_code: "safety_investigation", q: "needle" }, repository, now }),
    { code: "ADMIN_ONLY" }
  );
  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: admin, query: { reason_code: "curiosity", q: "needle" }, repository, now }),
    { code: "ADMIN_CHAT_SEARCH_REASON_INVALID" }
  );
  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: admin, query: { reason_code: "system_debug", q: "   " }, repository, now }),
    { code: "ADMIN_CHAT_SEARCH_QUERY_REQUIRED" }
  );
});

test("admin chat search covers all chat types case-insensitively with bounded context and redaction", async () => {
  const records = [];
  for (const conversationType of ["glade", "whisper", "district", "congress"]) {
    for (let index = 0; index < 25; index += 1) {
      records.push(message({
        conversationType,
        conversationId: `${conversationType}-1`,
        messageId: `${conversationType}-${String(index).padStart(2, "0")}`,
        body: index === 12 ? `${conversationType} Safety NEEDLE body` : `${conversationType} context ${index}`,
        createdAt: `2026-04-29T11:${String(index).padStart(2, "0")}:00.000Z`
      }));
    }
    records.push(message({
      conversationType,
      conversationId: `${conversationType}-1`,
      messageId: `${conversationType}-media`,
      messageType: "media",
      body: null,
      previewText: "https://cdn.example/raw.jpg",
      mediaUrl: "https://cdn.example/raw.jpg",
      mediaExpiresAt: "2026-04-29T11:10:00.000Z",
      createdAt: "2026-04-29T11:13:30.000Z"
    }));
  }
  for (let index = 0; index < 25; index += 1) {
    records.push(message({ conversationType: "glade", conversationId: `glade-extra-${index}`, messageId: `extra-${index}`, body: `extra needle ${index}`, createdAt: `2026-04-29T11:${String(30 + index).padStart(2, "0")}:00.000Z` }));
  }
  const result = await backend.searchAdminChatMessages({
    actor: admin,
    query: { reason_code: "safety_investigation", q: "needle" },
    repository: backend.createInMemoryAdminChatSearchRepository(records),
    now,
    traceId: "trace-chat-search"
  });

  assert.equal(result.response.totals.match_count, 20);
  assert.deepEqual(result.response.chat_types, ["glade", "whisper", "district", "congress"]);
  const firstTypedMatches = result.response.matches.filter((item) => ["glade-12", "whisper-12", "district-12", "congress-12"].includes(item.match.message_id));
  assert.equal(firstTypedMatches.length, 4);
  assert.equal(firstTypedMatches[0].context_before.length, 10);
  assert.equal(firstTypedMatches[0].context_after.length, 10);
  assert.equal(firstTypedMatches[0].match.body.includes("NEEDLE"), true);
  assert.equal(firstTypedMatches[0].match.verified_location, undefined);
  assert.equal(firstTypedMatches[0].match.telegramInitData, undefined);
  const gladeMatch = firstTypedMatches.find((item) => item.match.message_id === "glade-12");
  const mediaContext = gladeMatch.context_after.find((item) => item.message_id === "glade-media");
  assert.equal(mediaContext.media.expired, true);
  assert.equal(mediaContext.media.media_url, undefined);
  assert.equal(mediaContext.preview_text, null);
  assert.equal(result.auditEventDrafts[0].auditType, "admin.chat_search_performed");
  assert.equal(result.auditEventDrafts[0].payload.result_count, 20);
  assert.equal(result.auditEventDrafts[0].payload.q, undefined);
  assert.equal(result.auditEventDrafts[0].payload.query_hash, undefined);
  assert.equal(result.auditEventDrafts[0].payload.body, undefined);
});

test("admin chat search applies retention and hold rules", async () => {
  const repository = backend.createInMemoryAdminChatSearchRepository([
    message({ conversationType: "whisper", conversationId: "whisper-old", messageId: "whisper-old", body: "needle old", createdAt: "2025-12-01T12:00:00.000Z" }),
    message({ conversationType: "whisper", conversationId: "whisper-hold", messageId: "whisper-hold", body: "needle hold", createdAt: "2025-12-01T12:00:00.000Z", retainedByHold: true }),
    message({ conversationType: "district", conversationId: "district-deleted", messageId: "district-deleted", body: "needle deleted", createdAt: "2026-04-01T12:00:00.000Z", physicallyDeleted: true })
  ]);

  const result = await backend.searchAdminChatMessages({ actor: admin, query: { reason_code: "legal_request", q: "needle" }, repository, now });

  assert.deepEqual(result.response.matches.map((item) => item.match.message_id), ["whisper-hold"]);
});

test("admin chat search HTTP handler commits audit before returning content and fails closed", async () => {
  const repository = backend.createInMemoryAdminChatSearchRepository([
    message({ conversationType: "glade", conversationId: "glade-http", messageId: "msg-http", body: "needle audited", createdAt: "2026-04-29T11:00:00.000Z" })
  ]);
  const committed = [];
  const ok = await backend.handleAdminChatSearchRequest({
    actor: admin,
    query: { reason_code: "abuse_prevention", q: "needle" },
    repository,
    commitAuditEvents: (drafts) => committed.push(...drafts),
    now,
    traceId: "trace-admin-chat-search"
  });

  assert.equal(ok.status, 200);
  assert.equal(committed.length, 1);
  assert.equal(ok.body.matches[0].match.body, "needle audited");

  const denied = await backend.handleAdminChatSearchRequest({
    actor: moderator,
    query: { reason_code: "abuse_prevention", q: "needle" },
    repository,
    commitAuditEvents: () => assert.fail("moderator denial must not audit broad search"),
    now,
    traceId: "trace-mod-denied"
  });
  assert.equal(denied.status, 403);
  assert.deepEqual(denied.body, {
    error: { code: "ADMIN_ONLY", message: "Insufficient role for this operation.", details: {} },
    trace_id: "trace-mod-denied"
  });

  let auditFailRepositoryCalled = false;
  const auditFailRepository = {
    listMessages: () => {
      auditFailRepositoryCalled = true;
      throw new Error("repository must not be called when audit fails");
    }
  };
  const auditFail = await backend.handleAdminChatSearchRequest({
    actor: admin,
    query: { reason_code: "abuse_prevention", q: "needle" },
    repository: auditFailRepository,
    commitAuditEvents: () => {
      throw new Error("audit unavailable");
    },
    now,
    traceId: "trace-audit-fail"
  });
  assert.equal(auditFail.status, 400);
  assert.deepEqual(auditFail.body, {
    error: { code: "ADMIN_REQUEST_INVALID", message: "Admin request is invalid.", details: {} },
    trace_id: "trace-audit-fail"
  });
  assert.equal(auditFailRepositoryCalled, false);
});

test("admin chat search HTTP handler can commit through injected audit store", async () => {
  const repository = backend.createInMemoryAdminChatSearchRepository([
    message({ conversationType: "district", conversationId: "district-audit-store", messageId: "msg-audit-store", body: "needle durable", createdAt: "2026-04-29T11:00:00.000Z" })
  ]);
  const auditStore = backend.createInMemoryAuditEventStore();

  const result = await backend.handleAdminChatSearchRequest({
    actor: admin,
    query: { reason_code: "system_debug", q: "needle", chat_type: "district" },
    repository,
    auditStore,
    now,
    traceId: "trace-admin-audit-store"
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.matches[0].match.body, "needle durable");
  assert.equal(auditStore.list().length, 1);
  assert.equal(auditStore.list()[0].action, "admin.chat_search_performed");
  assert.equal(auditStore.list()[0].reasonCode, "system_debug");
  assert.equal(auditStore.list()[0].metadata.body, undefined);
});

test("glade admin search adapter feeds common admin search while moderator broad search stays denied", async () => {
  const repository = backend.createGladeAdminChatSearchRepository([
    gladeMessage({ messageId: "glade-search-1", body: "local NEEDLE for admin", createdAt: "2026-04-29T10:00:00.000Z" }),
    gladeMessage({ messageId: "glade-search-media", messageType: "media", body: null, mediaId: "media-1", createdAt: "2026-04-29T10:01:00.000Z" })
  ]);

  const result = await backend.searchAdminChatMessages({
    actor: admin,
    query: { reason_code: "safety_investigation", q: "needle", chat_type: "glade" },
    repository,
    now
  });

  assert.equal(result.response.chat_types.length, 1);
  assert.equal(result.response.chat_types[0], "glade");
  assert.equal(result.response.matches.length, 1);
  assert.equal(result.response.matches[0].match.conversation_type, "glade");
  assert.equal(result.response.matches[0].match.conversation_id, "glade-admin-1");
  assert.equal(result.response.matches[0].match.body, "local NEEDLE for admin");
  assert.equal(result.response.matches[0].context_after[0].media.expired, true);
  assert.equal(result.response.matches[0].context_after[0].media.media_url, undefined);
  assert.equal(result.auditEventDrafts[0].payload.chat_types[0], "glade");
  assert.equal(result.auditEventDrafts[0].payload.q, undefined);

  await assert.rejects(
    () => backend.searchAdminChatMessages({ actor: moderator, query: { reason_code: "safety_investigation", q: "needle", chat_type: "glade" }, repository, now }),
    { code: "ADMIN_ONLY" }
  );
});

test("glade moderator access adapter remains case-grant bounded", async () => {
  const adapter = backend.createGladeModerationContextMessagesAdapter([
    gladeMessage({ messageId: "case-in", body: "case context", createdAt: "2026-04-29T10:00:00.000Z" }),
    gladeMessage({ messageId: "case-out", chatId: "glade-other", body: "outside context", createdAt: "2026-04-29T10:00:00.000Z" })
  ]);
  const report = {
    reportId: "report-glade",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    conversationType: "glade",
    conversationId: "glade-admin-1",
    status: "open"
  };
  const grant = {
    grantId: "grant-glade",
    reportId: "report-glade",
    grantType: "report_context",
    actorAccountId: moderator.accountId,
    actorRole: "moderator",
    reasonCode: "safety_investigation",
    conversationType: "glade",
    conversationIds: ["glade-admin-1"],
    participantIds: [],
    messageFrom: new Date("2026-04-29T09:00:00.000Z"),
    messageTo: new Date("2026-04-29T11:00:00.000Z"),
    expiresAt: new Date("2026-04-29T13:00:00.000Z")
  };

  const allowed = await backend.readModerationContextMessages({
    actor: moderator,
    report,
    grant,
    conversationType: "glade",
    conversationId: "glade-admin-1",
    adapters: [adapter],
    now
  });
  assert.deepEqual(allowed.response.messages.map((item) => item.message_id), ["case-in"]);
  assert.equal(allowed.auditEventDrafts[0].payload.result_count, 1);

  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report, grant, conversationType: "glade", conversationId: "glade-other", adapters: [adapter], now }),
    { code: "CASE_GRANT_SCOPE_DENIED" }
  );
});

test("frontend-admin chat search adapter exposes only admin search surface", () => {
  assert.equal(frontendAdmin.adminChatSearchRoutes.search, "/api/v1/admin/chat-search");
  assert.equal(frontendAdmin.createAdminChatSearchSummary({ query: { reason_code: "system_debug", q: "needle", chat_type: ["glade", "district"] }, matchCount: 2, contextCount: 4 }), "system_debug:glade,district:matches=2:context=4");
});

function message(input) {
  return {
    conversationType: input.conversationType,
    conversationId: input.conversationId,
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId ?? "char-author",
    authorPublicNickname: input.authorPublicNickname ?? "Search Author",
    messageType: input.messageType ?? "text",
    body: input.body,
    previewText: input.previewText ?? null,
    mediaType: input.mediaType ?? "image",
    mediaUrl: input.mediaUrl ?? null,
    mediaExpiresAt: input.mediaExpiresAt ? new Date(input.mediaExpiresAt) : null,
    createdAt: new Date(input.createdAt),
    retainedByHold: input.retainedByHold ?? false,
    physicallyDeleted: input.physicallyDeleted ?? false,
    verifiedLocation: { latitude: 55.75, longitude: 37.61 },
    displayLocation: { lat: 55.75, lon: 37.61 },
    telegramInitData: "secret",
    sessionToken: "secret"
  };
}

function gladeMessage(input) {
  return backend.createGladeChatMessage({
    chatId: input.chatId ?? "glade-admin-1",
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId ?? "char-author",
    messageType: input.messageType ?? "text",
    body: input.body,
    media: input.messageType === "media" ? { mediaId: input.mediaId ?? "media", mediaType: "image" } : null,
    createdAt: new Date(input.createdAt)
  });
}

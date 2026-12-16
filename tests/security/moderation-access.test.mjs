import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const moderator = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };
const reporter = { accountId: "acc-reporter", characterId: "char-reporter" };

for (const conversationType of ["glade", "whisper", "district", "congress"]) {
  test(`case-grant context retrieval is scoped and redacted for ${conversationType}`, async () => {
    const conversationId = `${conversationType}-case`;
    const reportResult = backend.createReportCommand({
      actor: reporter,
      request: {
        operation_id: `op-report-${conversationType}`,
        report_id: `report-${conversationType}`,
        target_character_id: "char-target",
        reason_code: "harassment",
        description: "reported message context",
        conversation_type: conversationType,
        conversation_id: conversationId,
        message_id: `msg-${conversationType}-1`
      },
      now
    });
    const grant = backend.createReportContextGrantCommand({
      actor: moderator,
      report: reportResult.report,
      reportId: reportResult.report.reportId,
      request: {
        operation_id: `op-grant-${conversationType}`,
        grant_id: `grant-${conversationType}`,
        reason_code: "report_review",
        conversation_type: conversationType,
        conversation_ids: [conversationId],
        participant_ids: ["char-reporter", "char-target"],
        message_from: "2026-04-29T11:00:00.000Z",
        message_to: "2026-04-29T13:00:00.000Z"
      },
      now
    }).grant;
    const adapter = adapterFor(conversationType, [
      message({ conversationType, conversationId, messageId: `msg-${conversationType}-1`, body: "case body", createdAt: "2026-04-29T11:30:00.000Z" }),
      message({ conversationType, conversationId: `${conversationType}-other`, messageId: "msg-other", body: "outside", createdAt: "2026-04-29T11:30:00.000Z" }),
      message({ conversationType, conversationId, messageId: "msg-before", body: "too old", createdAt: "2026-04-29T10:59:59.000Z" }),
      message({ conversationType, conversationId, messageId: "msg-media", messageType: "media", body: null, previewText: "https://cdn.example/private.jpg leaked caption", mediaUrl: "https://cdn.example/private.jpg", mediaExpiresAt: "2026-04-29T11:59:00.000Z", createdAt: "2026-04-29T11:45:00.000Z" })
    ]);

    const result = await backend.readModerationContextMessages({
      actor: moderator,
      report: reportResult.report,
      grant,
      conversationType,
      conversationId,
      adapters: [adapter],
      now
    });

    assert.deepEqual(result.response.messages.map((item) => item.message_id), [`msg-${conversationType}-1`, "msg-media"]);
    assert.equal(result.response.messages[0].body, "case body");
    assert.equal(result.response.messages[0].verified_location, undefined);
    assert.equal(result.response.messages[1].body, null);
    assert.equal(result.response.messages[1].preview_text, null);
    assert.equal(result.response.messages[1].media.expired, true);
    assert.equal(result.response.messages[1].media.media_url, undefined);
    assert.equal(result.auditEventDrafts[0].auditType, "moderation.context_viewed");
    assert.equal(result.auditEventDrafts[0].payload.result_count, 2);
    assert.equal(result.auditEventDrafts[0].payload.body, undefined);
  });
}

test("context retrieval denies expired grants, closed reports, wrong actors and unscoped conversations", async () => {
  const reportResult = backend.createReportCommand({
    actor: reporter,
    request: {
      operation_id: "op-report-denials",
      report_id: "report-denials",
      target_character_id: "char-target",
      reason_code: "spam",
      description: "denial checks",
      conversation_type: "glade",
      conversation_id: "glade-denials",
      message_id: "msg-denials"
    },
    now
  });
  const activeGrant = backend.createReportContextGrantCommand({
    actor: moderator,
    report: reportResult.report,
    reportId: reportResult.report.reportId,
    request: {
      operation_id: "op-grant-denials",
      grant_id: "grant-denials",
      reason_code: "report_review",
      conversation_type: "glade",
      conversation_ids: ["glade-denials"],
      participant_ids: ["char-reporter"],
      message_from: "2026-04-29T11:00:00.000Z",
      message_to: "2026-04-29T13:00:00.000Z"
    },
    now
  }).grant;
  const adapter = adapterFor("glade", [message({ conversationType: "glade", conversationId: "glade-denials", messageId: "msg-denials", body: "ok", createdAt: "2026-04-29T11:30:00.000Z" })]);

  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: { accountId: "acc-other", characterId: "char-other", roles: ["moderator"] }, report: reportResult.report, grant: activeGrant, conversationType: "glade", conversationId: "glade-denials", adapters: [adapter], now }),
    { code: "CASE_GRANT_ACTOR_MISMATCH" }
  );
  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: { ...moderator, roles: ["user"] }, report: reportResult.report, grant: activeGrant, conversationType: "glade", conversationId: "glade-denials", adapters: [adapter], now }),
    { code: "MODERATOR_ONLY" }
  );
  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report: reportResult.report, grant: activeGrant, conversationType: "glade", conversationId: "glade-other", adapters: [adapter], now }),
    { code: "CASE_GRANT_SCOPE_DENIED" }
  );
  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report: { ...reportResult.report, status: "resolved" }, grant: activeGrant, conversationType: "glade", conversationId: "glade-denials", adapters: [adapter], now }),
    { code: "REPORT_NOT_OPEN" }
  );
  await assert.rejects(
    () => backend.readModerationContextMessages({ actor: moderator, report: reportResult.report, grant: { ...activeGrant, expiresAt: new Date("2026-04-29T11:59:59.000Z") }, conversationType: "glade", conversationId: "glade-denials", adapters: [adapter], now }),
    { code: "CASE_GRANT_EXPIRED" }
  );
});

test("HTTP handler returns stable envelope for wrong grant scope", async () => {
  const report = backend.createReport({
    reportId: "report-http-context",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    reasonCode: "other",
    description: "http context",
    conversationType: "glade",
    conversationId: "glade-http",
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-http-context",
    report,
    actorAccountId: "acc-mod",
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "glade",
    conversationIds: ["glade-http"],
    participantIds: ["char-reporter"],
    messageFrom: new Date("2026-04-29T11:00:00.000Z"),
    messageTo: new Date("2026-04-29T13:00:00.000Z"),
    now
  });
  const result = await backend.handleReadReportContextMessagesRequest({
    actor: moderator,
    params: { report_id: "report-http-context", grant_id: "grant-http-context" },
    query: { conversation_type: "glade", conversation_id: "glade-other" },
    findReport: () => report,
    findGrant: () => grant,
    commitAuditEvents: () => assert.fail("audit must not commit for denied context access"),
    adapters: [adapterFor("glade", [])],
    now,
    traceId: "trace-context"
  });

  assert.equal(result.status, 403);
  assert.deepEqual(result.body, {
    error: { code: "CASE_GRANT_SCOPE_DENIED", message: "Conversation is outside the active case grant scope.", details: {} },
    trace_id: "trace-context"
  });
});

test("HTTP handler commits audit draft before returning context messages", async () => {
  const report = backend.createReport({
    reportId: "report-http-audit",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    reasonCode: "other",
    description: "http audit context",
    conversationType: "glade",
    conversationId: "glade-http-audit",
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-http-audit",
    report,
    actorAccountId: "acc-mod",
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "glade",
    conversationIds: ["glade-http-audit"],
    participantIds: ["char-reporter"],
    messageFrom: new Date("2026-04-29T11:00:00.000Z"),
    messageTo: new Date("2026-04-29T13:00:00.000Z"),
    now
  });
  const committedDrafts = [];

  const result = await backend.handleReadReportContextMessagesRequest({
    actor: moderator,
    params: { report_id: "report-http-audit", grant_id: "grant-http-audit" },
    query: { conversation_type: "glade", conversation_id: "glade-http-audit" },
    findReport: () => report,
    findGrant: () => grant,
    commitAuditEvents: (drafts) => committedDrafts.push(...drafts),
    adapters: [adapterFor("glade", [message({ conversationType: "glade", conversationId: "glade-http-audit", messageId: "msg-http-audit", body: "audited body", createdAt: "2026-04-29T11:30:00.000Z" })])],
    now,
    traceId: "trace-audit"
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.messages[0].body, "audited body");
  assert.equal(committedDrafts.length, 1);
  assert.equal(committedDrafts[0].auditType, "moderation.context_viewed");
  assert.equal(committedDrafts[0].payload.report_id, "report-http-audit");
  assert.equal(committedDrafts[0].payload.grant_id, "grant-http-audit");
  assert.equal(committedDrafts[0].payload.result_count, null);
  assert.equal(committedDrafts[0].payload.body, undefined);
});

test("HTTP handler can persist context audit through injected audit store", async () => {
  const report = backend.createReport({
    reportId: "report-http-audit-store",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    reasonCode: "other",
    description: "http audit store context",
    conversationType: "glade",
    conversationId: "glade-http-audit-store",
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-http-audit-store",
    report,
    actorAccountId: "acc-mod",
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "glade",
    conversationIds: ["glade-http-audit-store"],
    participantIds: ["char-reporter"],
    messageFrom: new Date("2026-04-29T11:00:00.000Z"),
    messageTo: new Date("2026-04-29T13:00:00.000Z"),
    now
  });
  const auditStore = backend.createInMemoryAuditEventStore();

  const result = await backend.handleReadReportContextMessagesRequest({
    actor: moderator,
    params: { report_id: "report-http-audit-store", grant_id: "grant-http-audit-store" },
    query: { conversation_type: "glade", conversation_id: "glade-http-audit-store" },
    findReport: () => report,
    findGrant: () => grant,
    auditStore,
    adapters: [adapterFor("glade", [message({ conversationType: "glade", conversationId: "glade-http-audit-store", messageId: "msg-http-audit-store", body: "audited store body", createdAt: "2026-04-29T11:30:00.000Z" })])],
    now,
    traceId: "trace-audit-store"
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.messages[0].body, "audited store body");
  assert.equal(auditStore.list().length, 1);
  assert.equal(auditStore.list()[0].action, "moderation.context_viewed");
  assert.equal(auditStore.list()[0].metadata.report_id, "report-http-audit-store");
  assert.equal(auditStore.list()[0].metadata.body, undefined);
});

test("HTTP handler fails closed when audit commit fails", async () => {
  const report = backend.createReport({
    reportId: "report-http-audit-fail",
    reporterCharacterId: "char-reporter",
    targetCharacterId: "char-target",
    reasonCode: "other",
    description: "http audit fail context",
    conversationType: "glade",
    conversationId: "glade-http-audit-fail",
    now
  });
  const grant = backend.createReportContextGrant({
    grantId: "grant-http-audit-fail",
    report,
    actorAccountId: "acc-mod",
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "glade",
    conversationIds: ["glade-http-audit-fail"],
    participantIds: ["char-reporter"],
    messageFrom: new Date("2026-04-29T11:00:00.000Z"),
    messageTo: new Date("2026-04-29T13:00:00.000Z"),
    now
  });

  let auditFailAdapterCalled = false;
  const auditFailAdapter = {
    conversationType: "glade",
    listMessages: () => {
      auditFailAdapterCalled = true;
      throw new Error("adapter must not be called when audit fails");
    }
  };
  const result = await backend.handleReadReportContextMessagesRequest({
    actor: moderator,
    params: { report_id: "report-http-audit-fail", grant_id: "grant-http-audit-fail" },
    query: { conversation_type: "glade", conversation_id: "glade-http-audit-fail" },
    findReport: () => report,
    findGrant: () => grant,
    commitAuditEvents: () => {
      throw new Error("audit unavailable");
    },
    adapters: [auditFailAdapter],
    now,
    traceId: "trace-audit-fail"
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.body, {
    error: { code: "MODERATION_REQUEST_INVALID", message: "Moderation request is invalid.", details: {} },
    trace_id: "trace-audit-fail"
  });
  assert.equal(auditFailAdapterCalled, false);
});

function adapterFor(conversationType, records) {
  return {
    conversationType,
    listMessages: ({ conversationId, from, to, limit }) => records
      .filter((record) => record.conversationId === conversationId && record.createdAt >= from && record.createdAt <= to)
      .slice(0, limit + 1)
  };
}

function message(input) {
  return {
    conversationType: input.conversationType,
    conversationId: input.conversationId,
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId ?? "char-author",
    authorPublicNickname: input.authorPublicNickname ?? "Case Author",
    messageType: input.messageType ?? "text",
    body: input.body,
    previewText: input.previewText ?? null,
    mediaType: input.mediaType ?? "image",
    mediaUrl: input.mediaUrl ?? null,
    mediaExpiresAt: input.mediaExpiresAt ? new Date(input.mediaExpiresAt) : null,
    createdAt: new Date(input.createdAt),
    verifiedLocation: { latitude: 1, longitude: 2 },
    telegramInitData: "secret"
  };
}

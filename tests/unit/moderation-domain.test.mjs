import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");

test("moderation report requires target and description", () => {
  assert.throws(
    () => backend.createReport({
      reportId: "report-1",
      reporterCharacterId: "char-1",
      targetCharacterId: "char-2",
      reasonCode: "spam",
      description: " ",
      now
    }),
    { code: "REPORT_DESCRIPTION_REQUIRED" }
  );

  assert.throws(
    () => backend.createReport({
      reportId: "report-1",
      reporterCharacterId: "char-1",
      reasonCode: "spam",
      description: "spam links",
      now
    }),
    { code: "REPORT_TARGET_REQUIRED" }
  );
});

test("moderation block rejects self-block and unblock self", () => {
  assert.throws(
    () => backend.createCharacterBlock({ blockerCharacterId: "char-1", blockedCharacterId: "char-1", now }),
    { code: "BLOCK_SELF_FORBIDDEN" }
  );
  assert.throws(
    () => backend.removeCharacterBlock({ existing: null, blockerCharacterId: "char-1", blockedCharacterId: "char-1", now }),
    { code: "BLOCK_SELF_FORBIDDEN" }
  );
});

test("moderation block graph hides active blocks except shared conversations", () => {
  const active = backend.createCharacterBlock({ blockerCharacterId: "char-1", blockedCharacterId: "char-2", now });
  const removed = backend.removeCharacterBlock({ existing: null, blockerCharacterId: "char-1", blockedCharacterId: "char-3", now });

  assert.deepEqual(backend.decideCharacterBlockVisibility({
    viewerCharacterId: "char-1",
    candidateCharacterId: "char-2",
    blocks: [active]
  }), {
    isBlockedByViewer: true,
    hasBlockedViewer: false,
    sharesConversationWithViewer: false,
    isHiddenFromViewerMap: true
  });

  assert.equal(backend.decideCharacterBlockVisibility({
    viewerCharacterId: "char-1",
    candidateCharacterId: "char-2",
    blocks: [active],
    sharedConversationCharacterIds: ["char-2"]
  }).isHiddenFromViewerMap, false);

  assert.equal(backend.decideCharacterBlockVisibility({
    viewerCharacterId: "char-1",
    candidateCharacterId: "char-3",
    blocks: [removed]
  }).isHiddenFromViewerMap, false);
});

test("report context grant requires bounded non-empty scope", () => {
  const report = backend.createReport({
    reportId: "report-1",
    reporterCharacterId: "char-1",
    targetCharacterId: "char-2",
    reasonCode: "unsafe_behavior",
    description: "threat in chat",
    now
  });

  assert.throws(
    () => backend.createReportContextGrant({
      grantId: "grant-1",
      report,
      actorAccountId: "acc-mod",
      actorRole: "moderator",
      reasonCode: "report_review",
      conversationType: "glade",
      conversationIds: [],
      participantIds: [],
      messageFrom: new Date("2026-04-29T11:00:00.000Z"),
      messageTo: now,
      now
    }),
    { code: "CASE_GRANT_SCOPE_REQUIRED" }
  );
});

test("report context grant rejects arbitrary conversation ids", () => {
  const report = backend.createReport({
    reportId: "report-conversation-scope",
    reporterCharacterId: "char-1",
    targetCharacterId: "char-2",
    reasonCode: "unsafe_behavior",
    description: "threat in attached glade",
    conversationType: "glade",
    conversationId: "glade-attached",
    messageId: "msg-attached",
    now
  });

  assert.throws(
    () => backend.createReportContextGrant({
      grantId: "grant-arbitrary-conversation",
      report,
      actorAccountId: "acc-mod",
      actorRole: "moderator",
      reasonCode: "report_review",
      conversationType: "glade",
      conversationIds: ["glade-unrelated"],
      participantIds: ["char-1"],
      messageFrom: new Date("2026-04-29T11:00:00.000Z"),
      messageTo: now,
      now
    }),
    { code: "CASE_GRANT_SCOPE_OUT_OF_CASE" }
  );
});

test("report context grant rejects unrelated participant ids", () => {
  const report = backend.createReport({
    reportId: "report-participant-scope",
    reporterCharacterId: "char-1",
    targetCharacterId: "char-2",
    reasonCode: "harassment",
    description: "participant scope review",
    now
  });

  assert.throws(
    () => backend.createReportContextGrant({
      grantId: "grant-unrelated-participant",
      report,
      actorAccountId: "acc-mod",
      actorRole: "moderator",
      reasonCode: "report_review",
      conversationType: "glade",
      conversationIds: [],
      participantIds: ["char-1", "char-unrelated"],
      messageFrom: new Date("2026-04-29T11:00:00.000Z"),
      messageTo: now,
      now
    }),
    { code: "CASE_GRANT_SCOPE_OUT_OF_CASE" }
  );
});

test("report context grant accepts valid attached conversation scope", () => {
  const report = backend.createReport({
    reportId: "report-valid-conversation-scope",
    reporterCharacterId: "char-1",
    targetCharacterId: "char-2",
    reasonCode: "spam",
    description: "valid attached conversation",
    conversationType: "glade",
    conversationId: "glade-attached",
    messageId: "msg-attached",
    now
  });

  const grant = backend.createReportContextGrant({
    grantId: "grant-valid-conversation",
    report,
    actorAccountId: "acc-mod",
    actorRole: "moderator",
    reasonCode: "report_review",
    conversationType: "glade",
    conversationIds: ["glade-attached"],
    participantIds: ["char-1", "char-2"],
    messageFrom: new Date("2026-04-29T11:00:00.000Z"),
    messageTo: now,
    now
  });

  assert.deepEqual(grant.conversationIds, ["glade-attached"]);
  assert.deepEqual(grant.participantIds, ["char-1", "char-2"]);
});

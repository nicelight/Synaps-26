import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const actor = { accountId: "acc-1", characterId: "char-1" };

test("create report command is idempotent and emits safe report outbox plus audit", () => {
  const store = backend.createInMemoryModerationIdempotencyStore();
  const request = {
    operation_id: "op-report-1",
    report_id: "report-1",
    target_character_id: "char-2",
    reason_code: "harassment",
    description: "public insult in glade",
    conversation_type: "glade",
    conversation_id: "glade-1",
    message_id: "msg-1"
  };

  const first = backend.createReportCommand({ actor, request, now, idempotencyStore: store });
  const replay = backend.createReportCommand({ actor, request, now, idempotencyStore: store });

  assert.equal(first.response.report.status, "open");
  assert.equal(first.outboxEventDrafts[0].eventType, "report.created");
  assert.equal(first.outboxEventDrafts[0].payload.description, undefined);
  assert.equal(first.auditEventDrafts[0].auditType, "report.created");
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.response.idempotency.replayed, true);
});

test("create report command rejects operation_id replay with different payload", () => {
  const store = backend.createInMemoryModerationIdempotencyStore();
  backend.createReportCommand({
    actor,
    request: { operation_id: "op-report-mismatch", report_id: "report-1", target_character_id: "char-2", reason_code: "spam", description: "spam" },
    now,
    idempotencyStore: store
  });

  assert.throws(
    () => backend.createReportCommand({
      actor,
      request: { operation_id: "op-report-mismatch", report_id: "report-1", target_character_id: "char-3", reason_code: "spam", description: "spam" },
      now,
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("block and unblock commands produce character events and audit", () => {
  const block = backend.createBlockCommand({
    actor,
    request: { operation_id: "op-block-1", blocked_character_id: "char-2" },
    now
  });
  const unblock = backend.removeBlockCommand({
    actor,
    blockedCharacterId: "char-2",
    existingBlock: block.block,
    request: { operation_id: "op-unblock-1" },
    now: new Date("2026-04-29T13:00:00.000Z")
  });

  assert.equal(block.response.block.state, "active");
  assert.equal(block.outboxEventDrafts[0].eventType, "character.blocked");
  assert.equal(unblock.response.block.state, "removed");
  assert.equal(unblock.outboxEventDrafts[0].eventType, "character.unblocked");
  assert.equal(unblock.auditEventDrafts[0].auditType, "character.unblocked");
});

test("moderator report status and context grant use RBAC session context", () => {
  const reportResult = backend.createReportCommand({
    actor,
    request: {
      operation_id: "op-report-rbac",
      report_id: "report-rbac",
      target_character_id: "char-2",
      reason_code: "other",
      description: "review me",
      conversation_type: "glade",
      conversation_id: "glade-1",
      message_id: "msg-1"
    },
    now
  });
  const userSession = { accountId: "acc-user", characterId: "char-user", roles: ["user"] };
  const moderatorSession = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

  assert.throws(
    () => backend.updateReportStatusCommand({ actor: userSession, report: reportResult.report, reportId: "report-rbac", request: { operation_id: "op-status-denied", status: "reviewing" }, now }),
    { code: "MODERATOR_ONLY" }
  );

  const status = backend.updateReportStatusCommand({
    actor: moderatorSession,
    report: reportResult.report,
    reportId: "report-rbac",
    request: { operation_id: "op-status-1", status: "reviewing" },
    now
  });
  assert.equal(status.response.report.status, "reviewing");
  assert.equal(status.auditEventDrafts[0].auditType, "report.status_updated");

  const grant = backend.createReportContextGrantCommand({
    actor: moderatorSession,
    report: status.report,
    reportId: "report-rbac",
    request: {
      operation_id: "op-grant-1",
      grant_id: "grant-1",
      reason_code: "report_review",
      conversation_type: "glade",
      conversation_ids: ["glade-1"],
      participant_ids: ["char-1"],
      message_from: "2026-04-29T11:00:00.000Z",
      message_to: "2026-04-29T12:00:00.000Z"
    },
    now
  });
  assert.equal(grant.response.grant.grant_type, "report_context");
  assert.equal(grant.auditEventDrafts[0].payload.conversation_count, 1);
  assert.equal(grant.outboxEventDrafts.length, 0);
});

test("moderator report context grant rejects arbitrary conversation injection", () => {
  const reportResult = backend.createReportCommand({
    actor,
    request: {
      operation_id: "op-report-grant-conversation-scope",
      report_id: "report-grant-conversation-scope",
      target_character_id: "char-2",
      reason_code: "harassment",
      description: "attached glade only",
      conversation_type: "glade",
      conversation_id: "glade-attached",
      message_id: "msg-attached"
    },
    now
  });
  const moderatorSession = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

  assert.throws(
    () => backend.createReportContextGrantCommand({
      actor: moderatorSession,
      report: reportResult.report,
      reportId: "report-grant-conversation-scope",
      request: {
        operation_id: "op-grant-arbitrary-conversation",
        grant_id: "grant-arbitrary-conversation",
        reason_code: "report_review",
        conversation_type: "glade",
        conversation_ids: ["glade-unrelated"],
        participant_ids: ["char-1"],
        message_from: "2026-04-29T11:00:00.000Z",
        message_to: "2026-04-29T12:00:00.000Z"
      },
      now
    }),
    { code: "CASE_GRANT_SCOPE_OUT_OF_CASE" }
  );
});

test("moderator report context grant rejects unrelated participant injection", () => {
  const reportResult = backend.createReportCommand({
    actor,
    request: { operation_id: "op-report-grant-participant-scope", report_id: "report-grant-participant-scope", target_character_id: "char-2", reason_code: "spam", description: "participants only" },
    now
  });
  const moderatorSession = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

  assert.throws(
    () => backend.createReportContextGrantCommand({
      actor: moderatorSession,
      report: reportResult.report,
      reportId: "report-grant-participant-scope",
      request: {
        operation_id: "op-grant-unrelated-participant",
        grant_id: "grant-unrelated-participant",
        reason_code: "report_review",
        conversation_type: "glade",
        conversation_ids: [],
        participant_ids: ["char-1", "char-unrelated"],
        message_from: "2026-04-29T11:00:00.000Z",
        message_to: "2026-04-29T12:00:00.000Z"
      },
      now
    }),
    { code: "CASE_GRANT_SCOPE_OUT_OF_CASE" }
  );
});

test("moderator report context grant accepts valid attached conversation scope", () => {
  const reportResult = backend.createReportCommand({
    actor,
    request: {
      operation_id: "op-report-grant-valid-conversation",
      report_id: "report-grant-valid-conversation",
      target_character_id: "char-2",
      reason_code: "unsafe_behavior",
      description: "valid attached scope",
      conversation_type: "glade",
      conversation_id: "glade-attached",
      message_id: "msg-attached"
    },
    now
  });
  const moderatorSession = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

  const grant = backend.createReportContextGrantCommand({
    actor: moderatorSession,
    report: reportResult.report,
    reportId: "report-grant-valid-conversation",
    request: {
      operation_id: "op-grant-valid-conversation",
      grant_id: "grant-valid-conversation",
      reason_code: "report_review",
      conversation_type: "glade",
      conversation_ids: ["glade-attached"],
      participant_ids: ["char-1", "char-2"],
      message_from: "2026-04-29T11:00:00.000Z",
      message_to: "2026-04-29T12:00:00.000Z"
    },
    now
  });

  assert.deepEqual(grant.response.grant.conversation_ids, ["glade-attached"]);
  assert.deepEqual(grant.response.grant.participant_ids, ["char-1", "char-2"]);
});

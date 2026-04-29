import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");

test("report.created payload allows only safe report metadata", () => {
  const report = backend.createReport({
    reportId: "report-contract",
    reporterCharacterId: "char-1",
    targetCharacterId: "char-2",
    reasonCode: "harassment",
    description: "body must stay out of event",
    now
  });
  const draft = backend.createReportCreatedOutboxDraft({ report, revision: "1", occurredAt: now });

  assert.equal(draft.eventType, "report.created");
  assert.deepEqual(Object.keys(draft.payload).sort(), [
    "occurred_at",
    "reason_code",
    "report_id",
    "reporter_character_id",
    "revision",
    "status",
    "target_character_id"
  ].sort());
  assert.equal("description" in draft.payload, false);
});

test("moderation event contracts reject private body and exact location fields", () => {
  assert.throws(
    () => backend.assertReportCreatedPayload({
      report_id: "report-1",
      reporter_character_id: "char-1",
      target_character_id: "char-2",
      status: "open",
      reason_code: "spam",
      description: "leak",
      revision: "1",
      occurred_at: now.toISOString()
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );

  assert.throws(
    () => backend.assertCharacterBlockedPayload({
      character_id: "char-1",
      blocker_character_id: "char-1",
      blocked_character_id: "char-2",
      block_status: "blocked",
      revision: "1",
      occurred_at: now.toISOString(),
      verified_location: { lat: 55.7, lon: 37.6 }
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
});

test("report topic authorization requires reporter or active moderator grant", () => {
  assert.equal(backend.canReceiveReportTopic({
    topicKey: "report:report-1",
    subscriberCharacterId: "char-1",
    reporterCharacterId: "char-1",
    hasReportReviewPermission: false
  }), true);

  assert.equal(backend.canReceiveReportTopic({
    topicKey: "report:report-1",
    subscriberAccountId: "acc-mod",
    reporterCharacterId: "char-1",
    hasReportReviewPermission: true,
    activeGrantId: "grant-1"
  }), true);

  assert.equal(backend.canReceiveReportTopic({
    topicKey: "report:report-1",
    subscriberAccountId: "acc-mod",
    reporterCharacterId: "char-1",
    hasReportReviewPermission: true
  }), false);
});

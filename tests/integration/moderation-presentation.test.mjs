import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");

test("report HTTP handler returns API error envelope without leaking description", async () => {
  const result = await backend.handleCreateReportRequest({
    actor: { accountId: "acc-1", characterId: "char-1" },
    body: {
      operation_id: "op-report-http",
      report_id: "report-http",
      target_character_id: "char-2",
      reason_code: "spam",
      description: " "
    },
    now,
    traceId: "trace-report"
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.body, {
    error: { code: "REPORT_DESCRIPTION_REQUIRED", message: "Report description is required.", details: {} },
    trace_id: "trace-report"
  });
});

test("moderator grant handler denies normal user session", async () => {
  const report = backend.createReport({
    reportId: "report-http-grant",
    reporterCharacterId: "char-1",
    targetCharacterId: "char-2",
    reasonCode: "other",
    description: "needs review",
    now
  });

  const result = await backend.handleCreateReportContextGrantRequest({
    actor: { accountId: "acc-user", characterId: "char-user", roles: ["user"] },
    params: { report_id: "report-http-grant" },
    body: {
      operation_id: "op-grant-http",
      grant_id: "grant-http",
      reason_code: "report_review",
      conversation_type: "glade",
      conversation_ids: ["glade-1"],
      participant_ids: ["char-1"],
      message_from: "2026-04-29T11:00:00.000Z",
      message_to: "2026-04-29T12:00:00.000Z"
    },
    findReport: () => report,
    now,
    traceId: "trace-grant"
  });

  assert.equal(result.status, 403);
  assert.equal(result.body.error.code, "MODERATOR_ONLY");
});

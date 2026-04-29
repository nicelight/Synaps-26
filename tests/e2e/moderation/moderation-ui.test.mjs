import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

test("moderation presentation contract requires target and description without break-glass UI", () => {
  const missing = frontend.buildReportComposerState({ targetCharacterId: null, description: "" });
  const ready = frontend.buildReportComposerState({ targetCharacterId: "char-2", description: "unsafe" });

  assert.equal(missing.canSubmit, false);
  assert.equal(missing.targetRequired, true);
  assert.equal(missing.descriptionRequired, true);
  assert.equal(ready.canSubmit, true);
  assert.equal(ready.contract.createReportEndpoint, "/api/v1/reports");
  assert.equal(ready.contract.broadChatSearchEnabled, false);
  assert.equal(ready.contract.breakGlassUiEnabled, false);
});

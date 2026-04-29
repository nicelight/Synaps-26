import assert from "node:assert/strict";
import test from "node:test";
import { getHarnessLayer } from "../harness/layers.mjs";

test("e2e harness is wired", () => {
  assert.equal(getHarnessLayer("e2e").description, "critical user and admin flows");
});

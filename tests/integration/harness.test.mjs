import assert from "node:assert/strict";
import test from "node:test";
import { getHarnessLayer } from "../harness/layers.mjs";

test("integration harness is wired", () => {
  assert.equal(getHarnessLayer("integration").description, "endpoint, persistence and cross-boundary contracts");
});

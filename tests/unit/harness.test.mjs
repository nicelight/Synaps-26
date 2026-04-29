import assert from "node:assert/strict";
import test from "node:test";
import { getHarnessLayer } from "../harness/layers.mjs";

test("unit harness is wired", () => {
  assert.equal(getHarnessLayer("unit").description, "domain and pure application rules");
});

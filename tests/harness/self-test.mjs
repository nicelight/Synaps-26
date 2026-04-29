import assert from "node:assert/strict";
import process from "node:process";
import { discoverLayerTests, getHarnessLayer, knownLayerNames } from "./layers.mjs";

const root = process.cwd();
const expectedLayers = ["unit", "integration", "e2e"];

assert.deepEqual(knownLayerNames(), expectedLayers);
assert.equal(getHarnessLayer("unit").directory, "tests/unit");
assert.throws(() => getHarnessLayer("unknown"), /Unknown test layer/);

for (const layerName of expectedLayers) {
  const files = await discoverLayerTests(root, layerName);
  assert.equal(files.every((filePath) => filePath.endsWith(".test.mjs")), true);
}

console.log("PASS harness self-test: unit/integration/e2e gates are discoverable");

import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { discoverLayerTests, getHarnessLayer } from "./layers.mjs";

const root = process.cwd();
const layerName = process.argv[2];
const layer = getHarnessLayer(layerName);
const files = await discoverLayerTests(root, layerName);

if (files.length === 0) {
  console.log(`PASS ${layerName}: no ${layer.description} test files found`);
  process.exit(0);
}

const relativeFiles = files.map((filePath) => path.relative(root, filePath));
console.log(`RUN ${layerName}: ${relativeFiles.length} file(s)`);

const child = spawn(process.execPath, ["--test", ...relativeFiles], {
  cwd: root,
  shell: false,
  stdio: "inherit"
});

child.on("exit", (code, signal) => {
  if (signal) {
    console.error(`FAIL ${layerName}: terminated by ${signal}`);
    process.exit(1);
  }
  process.exit(code ?? 1);
});

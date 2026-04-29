import { readdir } from "node:fs/promises";
import path from "node:path";

export const harnessLayers = Object.freeze({
  unit: {
    directory: "tests/unit",
    description: "domain and pure application rules"
  },
  integration: {
    directory: "tests/integration",
    description: "endpoint, persistence and cross-boundary contracts"
  },
  e2e: {
    directory: "tests/e2e",
    description: "critical user and admin flows"
  }
});

export function knownLayerNames() {
  return Object.keys(harnessLayers);
}

export function getHarnessLayer(layerName) {
  const layer = harnessLayers[layerName];
  if (!layer) {
    throw new Error(`Unknown test layer: ${layerName}. Expected one of: ${knownLayerNames().join(", ")}`);
  }
  return layer;
}

export async function discoverLayerTests(root, layerName) {
  const layer = getHarnessLayer(layerName);
  const directory = path.join(root, layer.directory);
  const files = await walk(directory);
  return files
    .filter((filePath) => filePath.endsWith(".test.mjs"))
    .sort((left, right) => left.localeCompare(right));
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

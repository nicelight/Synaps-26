import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const textRoots = ["backend/src", "frontend/src", "frontend-admin/src", "tests"];
const requiredScripts = ["lint", "typecheck", "test", "test:harness", "test:unit", "test:integration", "test:e2e"];

const packageJson = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
for (const scriptName of requiredScripts) {
  if (typeof packageJson.scripts?.[scriptName] !== "string") {
    throw new Error(`Missing package script: ${scriptName}`);
  }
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

for (const relativeRoot of textRoots) {
  const absoluteRoot = path.join(root, relativeRoot);
  if (!(await stat(absoluteRoot)).isDirectory()) {
    throw new Error(`Missing source root: ${relativeRoot}`);
  }
  for (const filePath of await walk(absoluteRoot)) {
    const content = await readFile(filePath, "utf8");
    if (content.charCodeAt(0) === 0xfeff) {
      throw new Error(`BOM is not allowed: ${path.relative(root, filePath)}`);
    }
  }
}

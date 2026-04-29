import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("family foundation seed upserts the State system family", () => {
  const joinedSeed = backend.familyFoundationSeedSql.join("\n");

  assert.deepEqual(backend.systemFamilySeed, {
    id: "00000000-0000-4000-8000-000000000009",
    name: "Государство",
    tag: "STATE",
    familyType: "state",
    color: "state",
    state: "active"
  });
  assert.match(joinedSeed, /INSERT INTO families \(id, name, tag, family_type, color, state\)/);
  assert.match(joinedSeed, /'Государство'/);
  assert.match(joinedSeed, /'STATE'/);
  assert.match(joinedSeed, /'state', 'state', 'active'/);
  assert.match(joinedSeed, /ON CONFLICT \(tag\) DO UPDATE/);
  assert.match(joinedSeed, /id = EXCLUDED\.id/);
  assert.match(joinedSeed, /updated_at = now\(\)\s+WHERE families\.id IS DISTINCT FROM EXCLUDED\.id/);
  assert.match(joinedSeed, /OR families\.name IS DISTINCT FROM EXCLUDED\.name/);
  assert.match(joinedSeed, /OR families\.family_type IS DISTINCT FROM EXCLUDED\.family_type/);
  assert.match(joinedSeed, /OR families\.color IS DISTINCT FROM EXCLUDED\.color/);
  assert.match(joinedSeed, /OR families\.state IS DISTINCT FROM EXCLUDED\.state/);
});

test("family foundation seed replay is a no-op after canonical values are restored", () => {
  const joinedSeed = backend.familyFoundationSeedSql.join("\n");

  assert.match(joinedSeed, /id = EXCLUDED\.id/);
  assert.doesNotMatch(joinedSeed, /ON CONFLICT \(tag\) DO UPDATE SET[\s\S]*updated_at = now\(\)\s*$/);
  assert.match(joinedSeed, /WHERE families\.id IS DISTINCT FROM EXCLUDED\.id[\s\S]*OR families\.state IS DISTINCT FROM EXCLUDED\.state/);
});

test("new MVP family creation defaults to white", () => {
  const now = new Date("2026-04-29T12:00:00.000Z");
  const founders = ["char-a", "char-b", "char-c", "char-d", "char-e"].map((characterId) => ({
    characterId,
    confirmedAt: now,
    evidence: {
      evidenceKind: "verified_location",
      locationState: "clean",
      canAuthorizeExactActions: true,
      point: { latitude: 55.7, longitude: 37.6 },
      capturedAt: now,
      accuracyMeters: 10
    }
  }));
  const establishedFriendships = [];
  for (let left = 0; left < founders.length; left += 1) {
    for (let right = left + 1; right < founders.length; right += 1) {
      establishedFriendships.push({ firstCharacterId: founders[left].characterId, secondCharacterId: founders[right].characterId });
    }
  }

  const result = backend.createFamilyFoundation({
    familyId: "family-white-seed-test",
    name: "Белая семья",
    tag: "WHT1",
    founders,
    establishedFriendships,
    now
  });

  assert.equal(result.type, "white");
  assert.equal(result.color, "white");
});

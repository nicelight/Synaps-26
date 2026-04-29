import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const activeDistrict = {
  districtId: "district-1",
  geoZoneId: "geo-zone-1",
  geoZoneKind: "district",
  geoZoneState: "active"
};

test("persistent district chat can be created only for active district GeoZone", () => {
  const createdAt = new Date("2026-04-28T00:00:00.000Z");
  const chat = backend.createPersistentDistrictChat({ ...activeDistrict, chatId: "chat-1", createdAt });

  assert.deepEqual(chat, {
    chatId: "chat-1",
    districtId: "district-1",
    geoZoneId: "geo-zone-1",
    createdAt
  });
  assert.throws(
    () => backend.createPersistentDistrictChat({ ...activeDistrict, geoZoneKind: "spot", chatId: "chat-spot" }),
    { code: "DISTRICT_CHAT_REQUIRES_DISTRICT_GEO_ZONE" }
  );
  assert.throws(
    () => backend.createPersistentDistrictChat({ ...activeDistrict, geoZoneState: "disabled", chatId: "chat-disabled" }),
    { code: "DISTRICT_CHAT_REQUIRES_ACTIVE_DISTRICT" }
  );
});

test("active district chat ownership invariant detects missing persistent chats", () => {
  assert.deepEqual(backend.activeDistrictsMissingChats([activeDistrict], []), [activeDistrict]);
  assert.doesNotThrow(() => backend.assertEveryActiveDistrictHasChat([activeDistrict], [{ districtId: "district-1" }]));
  assert.throws(
    () => backend.assertEveryActiveDistrictHasChat([activeDistrict], []),
    { code: "DISTRICT_CHAT_REQUIRES_ACTIVE_DISTRICT" }
  );
});

test("district chat repository creates only missing active district chats", () => {
  let next = 1;
  const repository = backend.createInMemoryDistrictChatRepository([], { createId: () => `chat-${next++}` });

  assert.deepEqual(repository.ensureChatsForActiveDistricts([activeDistrict]), [{
    chatId: "chat-1",
    districtId: "district-1",
    geoZoneId: "geo-zone-1",
    createdAt: repository.listChats()[0].createdAt
  }]);
  assert.deepEqual(repository.ensureChatsForActiveDistricts([activeDistrict]), []);
});

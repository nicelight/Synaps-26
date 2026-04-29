import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const frontendAdmin = await import(pathToFileURL(path.join(root, "dist/frontend-admin/src/index.js")).href);
const now = new Date("2026-04-29T12:00:00.000Z");
const adminSession = { accountId: "acc-admin", characterId: "char-admin", roles: ["admin"] };
const geoAdminSession = { accountId: "acc-geo-admin", characterId: "char-geo-admin", roles: ["geo_admin"] };
const moderatorSession = { accountId: "acc-mod", characterId: "char-mod", roles: ["moderator"] };

test("admin role update is idempotent and emits safe audit plus outbox", () => {
  const store = backend.createInMemoryAdminIdempotencyStore();
  const request = { operation_id: "op-role-1", roles: ["user", "moderator"] };

  const first = backend.updateAccountRolesCommand({ actor: adminSession, accountId: "acc-target", request, now, idempotencyStore: store });
  const replay = backend.updateAccountRolesCommand({ actor: adminSession, accountId: "acc-target", request, now, idempotencyStore: store });

  assert.deepEqual(first.response.account.roles, ["user", "moderator"]);
  assert.equal(first.outboxEventDrafts[0].eventType, "account.roles_updated");
  assert.equal(first.outboxEventDrafts[0].payload.session_id, undefined);
  assert.equal(first.auditEventDrafts[0].auditType, "account.roles_updated");
  assert.equal(replay.response.idempotency.replayed, true);
});

test("moderator cannot appoint moderators through admin role update", () => {
  assert.throws(
    () => backend.updateAccountRolesCommand({
      actor: moderatorSession,
      accountId: "acc-target",
      request: { operation_id: "op-role-denied", roles: ["moderator"] },
      now
    }),
    { code: "ADMIN_ONLY" }
  );
});

test("role operation_id replay with different payload is rejected", () => {
  const store = backend.createInMemoryAdminIdempotencyStore();
  backend.updateAccountRolesCommand({
    actor: adminSession,
    accountId: "acc-target",
    request: { operation_id: "op-role-mismatch", roles: ["user"] },
    now,
    idempotencyStore: store
  });

  assert.throws(
    () => backend.updateAccountRolesCommand({
      actor: adminSession,
      accountId: "acc-target",
      request: { operation_id: "op-role-mismatch", roles: ["user", "moderator"] },
      now,
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("admin character gender update allows bot, is idempotent and audits without sensitive payload", () => {
  const store = backend.createInMemoryAdminIdempotencyStore();
  const request = { operation_id: "op-character-gender-1", gender: "bot", public_nickname: "Helper" };

  const first = backend.adminUpdateCharacterGenderCommand({ actor: adminSession, characterId: "char-target", request, now, idempotencyStore: store });
  const replay = backend.adminUpdateCharacterGenderCommand({ actor: adminSession, characterId: "char-target", request, now, idempotencyStore: store });

  assert.equal(first.response.character.gender, "bot");
  assert.equal(first.outboxEventDrafts[0].eventType, "character.profile_updated");
  assert.equal(first.outboxEventDrafts[0].payload.gender, "bot");
  assert.equal(first.outboxEventDrafts[0].payload.verified_location, undefined);
  assert.equal(first.auditEventDrafts[0].auditType, "admin.character.gender_updated");
  assert.deepEqual(first.auditEventDrafts[0].payload, { character_id: "char-target", gender: "bot" });
  assert.equal(replay.response.idempotency.replayed, true);
});

test("ordinary user and moderator cannot assign bot gender through admin character endpoint", async () => {
  const userSession = { accountId: "acc-user", characterId: "char-user", roles: ["user"] };
  const result = await backend.handleAdminUpdateCharacterGenderRequest({
    actor: userSession,
    params: { character_id: "char-target" },
    body: { operation_id: "op-character-gender-denied", gender: "bot" },
    now,
    traceId: "trace-character-gender-denied"
  });

  assert.equal(result.status, 403);
  assert.equal(result.body.error.code, "ADMIN_ONLY");
  assert.throws(
    () => backend.adminUpdateCharacterGenderCommand({
      actor: moderatorSession,
      characterId: "char-target",
      request: { operation_id: "op-character-gender-mod-denied", gender: "bot" },
      now
    }),
    { code: "ADMIN_ONLY" }
  );
});

test("admin enlightened flag update emits allowlisted event and audit", () => {
  const result = backend.adminSetCharacterEnlightenedCommand({
    actor: adminSession,
    characterId: "char-target",
    request: { operation_id: "op-character-enlightened-1", enlightened: true },
    now
  });

  assert.equal(result.response.character.enlightened, true);
  assert.equal(result.outboxEventDrafts[0].eventType, "character.enlightened_updated");
  assert.deepEqual(result.outboxEventDrafts[0].payload, {
    character_id: "char-target",
    enlightened: true,
    revision: "1",
    occurred_at: now.toISOString()
  });
  assert.equal(result.auditEventDrafts[0].auditType, "admin.character.enlightened_updated");
});

test("public character DTO redacts admin-only enlightened flag and masks bot gender", () => {
  const publicDto = backend.toPublicCharacterProfileResponse({
    character_id: "char-target",
    nickname: "Helper",
    gender: "bot",
    avatar_url: "preset:bot:wanderer",
    enlightened: true,
    revision: "7"
  });

  assert.equal(publicDto.character.gender, "system");
  assert.equal(publicDto.character.enlightened, undefined);
});

test("frontend-admin character adapter exposes special-field actions without chat search", () => {
  assert.equal(frontendAdmin.adminCharacterRoutes.updateGender, "/api/v1/admin/characters/{character_id}/gender");
  assert.equal(frontendAdmin.adminCharacterRoutes.setEnlightened, "/api/v1/admin/characters/{character_id}/enlightened");
  assert.deepEqual(frontendAdmin.createAdminCharacterActionLabels({ nickname: "Helper", gender: "bot", enlightened: true }), [
    "Helper: gender=bot",
    "Helper: enlightened=yes"
  ]);
  assert.equal(frontendAdmin.adminCharacterRoutes.chatSearch, undefined);
});

test("admin geo spot mutation reuses FT-004 short code validation and emits audit/outbox", () => {
  const request = {
    operation_id: "op-spot-1",
    spot_id: "spot-1",
    geo_zone_id: "geo-spot-1",
    city_id: "city-1",
    district_id: "district-1",
    public_name: "Bench",
    spot_kind: "social",
    short_code: "abc1",
    state: "active",
    geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 25 }
  };

  const result = backend.adminMutateSpotCommand({ actor: geoAdminSession, mutation: "create", request, now });

  assert.equal(result.response.geo.short_code, "ABC1");
  assert.equal(result.outboxEventDrafts[0].eventType, "geo_zone.created");
  assert.equal(result.outboxEventDrafts[1].eventType, "spot.created");
  assert.equal(result.auditEventDrafts[0].auditType, "admin.geo.spot_mutated");
  assert.equal(result.auditEventDrafts[0].payload.geometry_shape_type, "circle");
  assert.equal(result.auditEventDrafts[0].payload.verified_location, undefined);
});

test("admin geo city create update and disable are idempotent and audited", async () => {
  const store = backend.createInMemoryAdminIdempotencyStore();
  const createRequest = { operation_id: "op-city-create-1", city_id: "city-1", public_name: "Moscow", state: "active" };

  const created = await backend.handleAdminCityMutationRequest({
    actor: geoAdminSession,
    mutation: "create",
    body: createRequest,
    now,
    idempotencyStore: store
  });
  const replay = await backend.handleAdminCityMutationRequest({
    actor: geoAdminSession,
    mutation: "create",
    body: createRequest,
    now,
    idempotencyStore: store
  });
  const updated = backend.adminMutateCityCommand({
    actor: geoAdminSession,
    mutation: "update",
    request: { operation_id: "op-city-update-1", city_id: "city-1", public_name: "Moscow Updated", state: "active" },
    now,
    currentRevision: 1n
  });
  const disabled = backend.adminMutateCityCommand({
    actor: geoAdminSession,
    mutation: "disable",
    request: { operation_id: "op-city-disable-1", city_id: "city-1", public_name: "Moscow Updated", state: "active" },
    now,
    currentRevision: 2n
  });

  assert.equal(created.status, 201);
  assert.equal(created.body.geo.kind, "city");
  assert.equal(replay.body.idempotency.replayed, true);
  assert.equal(updated.response.geo.public_name, "Moscow Updated");
  assert.equal(updated.auditEventDrafts[0].auditType, "admin.geo.city_mutated");
  assert.deepEqual(disabled.response.geo, {
    kind: "city",
    id: "city-1",
    geo_zone_id: null,
    city_id: "city-1",
    district_id: null,
    public_name: "Moscow Updated",
    state: "disabled",
    spot_kind: null,
    short_code: null,
    revision: "3"
  });
  assert.equal(disabled.auditEventDrafts[0].payload.state, "disabled");
});

test("admin geo district create update and disable preserve FT-004 validation and events", () => {
  const geometry = { shapeType: "polygon", coordinates: [[[37.6, 55.7], [37.7, 55.7], [37.7, 55.8], [37.6, 55.7]]] };
  const created = backend.adminMutateDistrictCommand({
    actor: geoAdminSession,
    mutation: "create",
    request: {
      operation_id: "op-district-create-1",
      district_id: "district-1",
      geo_zone_id: "geo-district-1",
      city_id: "city-1",
      public_name: "Central District",
      state: "active",
      geometry
    },
    now
  });
  const updated = backend.adminMutateDistrictCommand({
    actor: geoAdminSession,
    mutation: "update",
    request: {
      operation_id: "op-district-update-1",
      district_id: "district-1",
      geo_zone_id: "geo-district-1",
      city_id: "city-1",
      public_name: "Central District Updated",
      state: "active",
      geometry
    },
    now,
    currentRevision: 1n
  });

  assert.equal(created.outboxEventDrafts[0].eventType, "geo_zone.created");
  assert.equal(created.outboxEventDrafts[1].eventType, "district.created");
  assert.equal(updated.outboxEventDrafts[0].eventType, "geo_zone.updated");
  assert.equal(updated.outboxEventDrafts[1].eventType, "district.updated");
  assert.equal(updated.response.geo.public_name, "Central District Updated");
  assert.equal(updated.auditEventDrafts[0].payload.geometry_shape_type, "polygon");
});

test("admin geo spot update keeps validation, normalized short code and idempotency mismatch", () => {
  const store = backend.createInMemoryAdminIdempotencyStore();
  const request = {
    operation_id: "op-spot-update-1",
    spot_id: "spot-1",
    geo_zone_id: "geo-spot-1",
    city_id: "city-1",
    district_id: "district-1",
    public_name: "Bench Updated",
    spot_kind: "trash",
    short_code: "trs",
    state: "active",
    geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 25 }
  };

  const result = backend.adminMutateSpotCommand({ actor: geoAdminSession, mutation: "update", request, now, idempotencyStore: store });

  assert.equal(result.response.geo.short_code, "TRS");
  assert.equal(result.outboxEventDrafts[1].eventType, "spot.updated");
  assert.throws(
    () => backend.adminMutateSpotCommand({
      actor: geoAdminSession,
      mutation: "update",
      request: { ...request, public_name: "Different" },
      now,
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("admin geo district mutation rejects invalid geometry through FT-004 contract", () => {
  assert.throws(
    () => backend.adminMutateDistrictCommand({
      actor: geoAdminSession,
      mutation: "create",
      request: {
        operation_id: "op-district-invalid",
        district_id: "district-1",
        geo_zone_id: "geo-district-1",
        city_id: "city-1",
        public_name: "Broken District",
        state: "active",
        geometry: { shapeType: "polygon", coordinates: [[[37.6, 55.7], [37.7, 55.7], [37.8, 55.8]]] }
      },
      now
    }),
    { code: "GEO_GEOMETRY_INVALID" }
  );
});

test("admin geo district disable rejects active state", () => {
  assert.throws(
    () => backend.adminMutateDistrictCommand({
      actor: geoAdminSession,
      mutation: "disable",
      request: {
        operation_id: "op-district-disable-active",
        district_id: "district-1",
        geo_zone_id: "geo-district-1",
        city_id: "city-1",
        public_name: "Central District",
        state: "active",
        geometry: { shapeType: "polygon", coordinates: [[[37.6, 55.7], [37.7, 55.7], [37.7, 55.8], [37.6, 55.7]]] }
      },
      now
    }),
    { code: "GEO_DISABLE_STATE_REQUIRED" }
  );
});

test("admin geo spot disable rejects active state", () => {
  assert.throws(
    () => backend.adminMutateSpotCommand({
      actor: geoAdminSession,
      mutation: "disable",
      request: {
        operation_id: "op-spot-disable-active",
        spot_id: "spot-1",
        geo_zone_id: "geo-spot-1",
        city_id: "city-1",
        district_id: "district-1",
        public_name: "Bench",
        spot_kind: "social",
        short_code: "abc",
        state: "active",
        geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 25 }
      },
      now
    }),
    { code: "GEO_DISABLE_STATE_REQUIRED" }
  );
});

test("admin geo district disable emits disabled state and remains idempotent", () => {
  const store = backend.createInMemoryAdminIdempotencyStore();
  const request = {
    operation_id: "op-district-disable-1",
    district_id: "district-1",
    geo_zone_id: "geo-district-1",
    city_id: "city-1",
    public_name: "Central District",
    state: "disabled",
    disabled_at: now.toISOString(),
    geometry: { shapeType: "polygon", coordinates: [[[37.6, 55.7], [37.7, 55.7], [37.7, 55.8], [37.6, 55.7]]] }
  };

  const first = backend.adminMutateDistrictCommand({ actor: geoAdminSession, mutation: "disable", request, now, idempotencyStore: store });
  const replay = backend.adminMutateDistrictCommand({ actor: geoAdminSession, mutation: "disable", request, now, idempotencyStore: store });

  assert.equal(first.response.geo.state, "disabled");
  assert.equal(first.outboxEventDrafts[0].payload.state, "disabled");
  assert.equal(first.outboxEventDrafts[1].payload.state, "disabled");
  assert.equal(first.auditEventDrafts[0].payload.state, "disabled");
  assert.equal(replay.response.idempotency.replayed, true);
});

test("admin geo spot disable emits disabled event with disabled state", () => {
  const request = {
    operation_id: "op-spot-disable-1",
    spot_id: "spot-1",
    geo_zone_id: "geo-spot-1",
    city_id: "city-1",
    district_id: "district-1",
    public_name: "Bench",
    spot_kind: "social",
    short_code: "abc",
    state: "disabled",
    disabled_at: now.toISOString(),
    geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 25 }
  };

  const result = backend.adminMutateSpotCommand({ actor: geoAdminSession, mutation: "disable", request, now });

  assert.equal(result.response.geo.state, "disabled");
  assert.equal(result.outboxEventDrafts[0].payload.state, "disabled");
  assert.equal(result.outboxEventDrafts[1].eventType, "spot.disabled");
  assert.equal(result.outboxEventDrafts[1].payload.state, "disabled");
  assert.equal(result.auditEventDrafts[0].payload.state, "disabled");
});

test("admin presentation handler returns error envelope for non-admin role call", async () => {
  const result = await backend.handleUpdateAccountRolesRequest({
    actor: moderatorSession,
    params: { account_id: "acc-target" },
    body: { operation_id: "op-role-http-denied", roles: ["moderator"] },
    now,
    traceId: "trace-role-denied"
  });

  assert.equal(result.status, 403);
  assert.deepEqual(result.body, {
    error: { code: "ADMIN_ONLY", message: "Insufficient role for this operation.", details: {} },
    trace_id: "trace-role-denied"
  });
});

test("admin geo locations query groups by city and district for Web Admin", async () => {
  const repository = backend.createInMemoryAdminGeoLocationsRepository({
    cities: [
      { city_id: "city-1", public_name: "Moscow", state: "active", revision: 1n },
      { city_id: "city-2", public_name: "Disabled City", state: "disabled" }
    ],
    districts: [
      { district_id: "district-1", geo_zone_id: "geo-district-1", city_id: "city-1", public_name: "Central", state: "active", revision: 2n }
    ],
    spots: [
      { spot_id: "spot-1", geo_zone_id: "geo-spot-1", city_id: "city-1", district_id: "district-1", public_name: "Bench", spot_kind: "social", short_code: "SOC", state: "active" },
      { spot_id: "spot-2", geo_zone_id: "geo-spot-2", city_id: "city-1", district_id: null, public_name: "Trash", spot_kind: "trash", short_code: "TRS", state: "disabled" }
    ]
  });

  const result = await backend.handleAdminGeoLocationsRequest({ actor: moderatorSession, repository, query: { city_id: "city-1" }, traceId: "trace-admin-geo-list" });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body.totals, { cities: 1, districts: 1, spots: 2 });
  assert.equal(result.body.cities[0].districts[0].spots[0].spot_id, "spot-1");
  assert.equal(result.body.cities[0].unassigned_spots[0].spot_id, "spot-2");
  assert.equal(result.body.cities[0].districts[0].spots[0].verified_location, undefined);
  assert.deepEqual(frontendAdmin.createAdminGeoGroupedListRows(result.body), [
    "city:city-1:Moscow:active",
    "district:district-1:Central:active",
    "spot:spot-1:SOC:social:active",
    "spot:spot-2:TRS:trash:disabled"
  ]);
});

test("frontend-admin geo adapter exposes grouped locations and map actions without chat search", () => {
  assert.equal(frontendAdmin.adminGeoRoutes.locations, "/api/v1/admin/geo/locations");
  assert.equal(frontendAdmin.adminGeoRoutes.createSpot, "/api/v1/admin/geo/spots");
  assert.deepEqual(frontendAdmin.createAdminGeoMapActionLabels({ canMutate: true, selectedKind: "spot" }), [
    "view grouped locations",
    "create city",
    "create district",
    "create spot",
    "update spot",
    "disable spot"
  ]);
  assert.equal(frontendAdmin.adminGeoRoutes.chatSearch, undefined);
});

test("moderator can read admin geo locations but cannot mutate geo", async () => {
  const repository = backend.createInMemoryAdminGeoLocationsRepository({ cities: [{ city_id: "city-1", public_name: "Moscow", state: "active" }] });
  const read = await backend.handleAdminGeoLocationsRequest({ actor: moderatorSession, repository });
  const mutate = await backend.handleAdminCityMutationRequest({
    actor: moderatorSession,
    mutation: "create",
    body: { operation_id: "op-city-mod-denied", city_id: "city-1", public_name: "Moscow", state: "active" },
    now,
    traceId: "trace-city-mod-denied"
  });

  assert.equal(read.status, 200);
  assert.equal(mutate.status, 403);
  assert.equal(mutate.body.error.code, "ADMIN_ONLY");
});

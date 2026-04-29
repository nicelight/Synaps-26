import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

test("onboarding blocks map access until profile geo consent and starting status are complete", () => {
  const state = frontend.createOnboardingFlowState({
    sessionStatus: "authenticated",
    me: {
      account_id: "account-1",
      character: {
        character_id: "character-1",
        nickname: "Street Wanderer",
        gender: "male",
        avatar_url: "preset:male:wanderer"
      }
    },
    onboarding: { completed: false, missing_fields: ["geo_consent", "starting_status"] },
    selectedStatusText: null,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderOnboardingHtml(state);

  assert.equal(state.screen, "onboarding");
  assert.equal(state.currentStep, "geo_consent");
  assert.equal(state.mapAccess, "blocked");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.match(html, /data-map-access="blocked"/);
  assert.match(html, /Без стартового статуса карта заблокирована/);
  assert.match(frontend.onboardingCss, /100svh/);
  assert.match(frontend.onboardingCss, /env\(safe-area-inset-bottom/);
});

test("geo denial renders required product text and keeps user outside map", () => {
  const state = frontend.createOnboardingFlowState({
    sessionStatus: "authenticated",
    onboarding: { completed: false, missing_fields: ["geo_consent"] },
    geoConsentDenied: true,
    viewportWidth: 360,
    viewportHeight: 640
  });
  const html = frontend.renderOnboardingHtml(state);

  assert.equal(state.currentStep, "geo_consent");
  assert.equal(state.mapAccess, "blocked");
  assert.equal(state.geoConsent.denialText, "без геолокации на этой планете не прожить и дня");
  assert.match(html, /data-testid="geo-denial-text"/);
  assert.match(html, /без геолокации на этой планете не прожить и дня/);
  assert.match(frontend.onboardingCss, /synaps-earth-away/);
});

test("Telegram auth uses initData and cookie session response without exposing token fields", async () => {
  const calls = [];
  const client = frontend.createSafeMockOnboardingClient();
  const response = await frontend.authenticateTelegramMiniApp({
    runtime: { initData: "query_id=q&auth_date=1&hash=safe" },
    client: {
      ...client,
      authenticateTelegram: async (initData) => {
        calls.push(initData);
        return client.authenticateTelegram(initData);
      }
    }
  });

  assert.deepEqual(calls, ["query_id=q&auth_date=1&hash=safe"]);
  assert.equal(response.session, "cookie");
  assert.equal("access_token" in response, false);
  assert.equal("token" in response, false);
});

test("HTTP onboarding client sends credentials include and operation_id requests", async () => {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return {
      ok: true,
      json: async () => {
        if (String(url).endsWith("/auth/telegram")) {
          return { account_id: "account-1", character_id: "character-1", session: "cookie", expires_at: "2026-04-30T06:00:00.000Z" };
        }
        if (String(url).endsWith("/characters/me/profile")) {
          return { character_id: "character-1", nickname: "Neo", gender: "male", avatar_url: "preset:male:wanderer" };
        }
        return { completed: false, missing_fields: ["starting_status"] };
      }
    };
  };
  const client = frontend.createOnboardingHttpClient({ fetch, baseUrl: "https://app.example/" });

  await client.authenticateTelegram("init-data-safe");
  await frontend.submitOnboardingProfile({
    client,
    operationId: "00000000-0000-4000-8000-000000001001",
    nickname: "Neo",
    gender: "male"
  });
  await frontend.submitGeoConsent({
    client,
    operationId: "00000000-0000-4000-8000-000000001002",
    granted: true
  });

  assert.equal(calls.length, 3);
  assert.equal(calls.every((call) => call.init.credentials === "include"), true);
  assert.equal(calls.some((call) => "authorization" in (call.init.headers ?? {})), false);
  assert.deepEqual(JSON.parse(calls[1].init.body), {
    operation_id: "00000000-0000-4000-8000-000000001001",
    nickname: "Neo",
    gender: "male",
    avatar_url: null
  });
  assert.deepEqual(JSON.parse(calls[2].init.body), {
    operation_id: "00000000-0000-4000-8000-000000001002",
    granted: true
  });
});

test("starting status command uses status-selection mutation with snake_case operation_id", async () => {
  const calls = [];
  const response = await frontend.submitStartingStatus({
    operationId: "00000000-0000-4000-8000-000000001003",
    presetId: "00000000-0000-4000-8000-000000003101",
    client: {
      fetchStatusTopics: async () => frontend.safeMockStatusTopics,
      setCurrentStatus: async (request) => {
        calls.push(request);
        return {
          character_id: "character-1",
          current_status: {
            type: "preset",
            topic_id: "00000000-0000-4000-8000-000000003001",
            preset_id: request.preset_id,
            text: "школа",
            is_custom: false
          },
          custom_status_unlocked: false,
          revision: "3"
        };
      }
    }
  });

  assert.deepEqual(calls, [{
    operation_id: "00000000-0000-4000-8000-000000001003",
    status_type: "preset",
    preset_id: "00000000-0000-4000-8000-000000003101"
  }]);
  assert.equal(response.current_status.text, "школа");
});

test("safe error handling keeps backend details out of user state", async () => {
  const fetch = async () => ({
    ok: false,
    json: async () => ({
      error: {
        code: "TELEGRAM_AUTH_INVALID",
        message: "Telegram authentication failed.",
        details: { init_data: "should-not-render" }
      },
      trace_id: "trace-1"
    })
  });
  const client = frontend.createOnboardingHttpClient({ fetch });

  await assert.rejects(
    () => client.authenticateTelegram("secret-init-data"),
    (error) => error.code === "TELEGRAM_AUTH_INVALID" && error.message === "Telegram authentication failed." && !("details" in error)
  );
});

test("completed onboarding allows map action", () => {
  const state = frontend.createOnboardingFlowState({
    sessionStatus: "authenticated",
    onboarding: { completed: true, missing_fields: [] },
    selectedStatusText: "иду гулять",
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderOnboardingHtml(state);

  assert.equal(state.currentStep, "complete");
  assert.equal(state.mapAccess, "allowed");
  assert.match(html, /data-map-access="allowed"/);
  assert.match(html, />На карту<\/button>/);
});

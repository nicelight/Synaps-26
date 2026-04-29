import type { CharacterSocialStateResponse, StatusPickerClient } from "../status/index.js";

export type CharacterGender = "male" | "female" | "bot";
export type OnboardingStepId = "auth" | "profile" | "geo_consent" | "starting_status" | "complete";
export type OnboardingSessionStatus = "unknown" | "authenticating" | "authenticated" | "auth_failed";
export type OnboardingRequiredField = "gender" | "geo_consent" | "starting_status";

export interface TelegramMiniAppRuntime {
  readonly initData?: string;
}

export interface AuthSessionResponse {
  readonly account_id: string;
  readonly character_id: string | null;
  readonly session: "cookie";
  readonly expires_at: string;
}

export interface CurrentAccountCharacterResponse {
  readonly account_id: string;
  readonly character: {
    readonly character_id: string;
    readonly nickname: string;
    readonly gender: CharacterGender | null;
    readonly avatar_url: string | null;
  } | null;
}

export interface OnboardingStateResponse {
  readonly completed: boolean;
  readonly missing_fields: readonly OnboardingRequiredField[];
}

export interface UpdateCharacterProfileRequest {
  readonly operation_id: string;
  readonly nickname: string;
  readonly gender: Exclude<CharacterGender, "bot">;
  readonly avatar_url?: string | null;
}

export interface CharacterProfileResponse {
  readonly character_id: string;
  readonly nickname: string;
  readonly gender: Exclude<CharacterGender, "bot">;
  readonly avatar_url: string;
}

export interface SetGeoConsentRequest {
  readonly operation_id: string;
  readonly granted: boolean;
}

export interface OnboardingApiClient {
  readonly authenticateTelegram: (initData: string) => Promise<AuthSessionResponse>;
  readonly fetchMe: () => Promise<CurrentAccountCharacterResponse>;
  readonly fetchOnboardingState: () => Promise<OnboardingStateResponse>;
  readonly updateProfile: (request: UpdateCharacterProfileRequest) => Promise<CharacterProfileResponse>;
  readonly setGeoConsent: (request: SetGeoConsentRequest) => Promise<OnboardingStateResponse>;
}

export interface OnboardingFlowInput {
  readonly sessionStatus: OnboardingSessionStatus;
  readonly me?: CurrentAccountCharacterResponse | null;
  readonly onboarding?: OnboardingStateResponse | null;
  readonly selectedStatusText?: string | null;
  readonly geoConsentDenied?: boolean;
  readonly error?: OnboardingSafeError | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface OnboardingFlowState {
  readonly screen: "onboarding";
  readonly sessionStatus: OnboardingSessionStatus;
  readonly currentStep: OnboardingStepId;
  readonly mapAccess: "blocked" | "allowed";
  readonly steps: readonly OnboardingStepViewModel[];
  readonly profile: {
    readonly nickname: string;
    readonly gender: CharacterGender | null;
  };
  readonly geoConsent: {
    readonly granted: boolean;
    readonly denied: boolean;
    readonly denialText: typeof geoConsentDeniedText;
  };
  readonly startingStatus: {
    readonly required: boolean;
    readonly selectedText: string;
  };
  readonly error: OnboardingSafeError | null;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
}

export interface OnboardingStepViewModel {
  readonly id: OnboardingStepId;
  readonly title: string;
  readonly state: "done" | "current" | "locked";
}

export interface OnboardingSafeError {
  readonly code: string;
  readonly message: string;
}

export interface OnboardingHttpClientOptions {
  readonly fetch: typeof fetch;
  readonly baseUrl?: string;
}

export interface AuthenticateTelegramCommand {
  readonly runtime: TelegramMiniAppRuntime;
  readonly client: OnboardingApiClient;
}

export interface SubmitOnboardingProfileCommand {
  readonly client: OnboardingApiClient;
  readonly operationId: string;
  readonly nickname: string;
  readonly gender: Exclude<CharacterGender, "bot">;
  readonly avatarUrl?: string | null;
}

export interface SubmitGeoConsentCommand {
  readonly client: OnboardingApiClient;
  readonly operationId: string;
  readonly granted: boolean;
}

export interface SubmitStartingStatusCommand {
  readonly client: StatusPickerClient;
  readonly operationId: string;
  readonly presetId: string;
}

export const geoConsentDeniedText = "без геолокации на этой планете не прожить и дня";
export const onboardingGenericErrorText = "Не получилось выполнить шаг. Попробуйте еще раз.";

export function createOnboardingFlowState(input: OnboardingFlowInput): OnboardingFlowState {
  const missingFields = new Set<OnboardingRequiredField>(input.onboarding?.missing_fields ?? ["gender", "geo_consent", "starting_status"]);
  const completed = input.onboarding?.completed === true;
  const currentStep = pickCurrentStep(input.sessionStatus, missingFields, completed);

  return {
    screen: "onboarding",
    sessionStatus: input.sessionStatus,
    currentStep,
    mapAccess: completed && input.sessionStatus === "authenticated" ? "allowed" : "blocked",
    steps: createStepViewModels(currentStep, completed, input.sessionStatus),
    profile: {
      nickname: input.me?.character?.nickname ?? "",
      gender: input.me?.character?.gender ?? null
    },
    geoConsent: {
      granted: !missingFields.has("geo_consent"),
      denied: input.geoConsentDenied === true,
      denialText: geoConsentDeniedText
    },
    startingStatus: {
      required: missingFields.has("starting_status"),
      selectedText: input.selectedStatusText?.trim() || "Статус еще не выбран"
    },
    error: input.error ?? null,
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    }
  };
}

export async function authenticateTelegramMiniApp(command: AuthenticateTelegramCommand): Promise<AuthSessionResponse> {
  const initData = command.runtime.initData?.trim();
  if (!initData) {
    throw new OnboardingClientError("TELEGRAM_INIT_DATA_MISSING", "Open Synaps from Telegram to continue.");
  }
  return command.client.authenticateTelegram(initData);
}

export async function submitOnboardingProfile(command: SubmitOnboardingProfileCommand): Promise<CharacterProfileResponse> {
  return command.client.updateProfile({
    operation_id: command.operationId,
    nickname: command.nickname,
    gender: command.gender,
    avatar_url: command.avatarUrl ?? null
  });
}

export async function submitGeoConsent(command: SubmitGeoConsentCommand): Promise<OnboardingStateResponse> {
  return command.client.setGeoConsent({
    operation_id: command.operationId,
    granted: command.granted
  });
}

export async function submitStartingStatus(command: SubmitStartingStatusCommand): Promise<CharacterSocialStateResponse> {
  return command.client.setCurrentStatus({
    operation_id: command.operationId,
    status_type: "preset",
    preset_id: command.presetId
  });
}

export function createOnboardingHttpClient(options: OnboardingHttpClientOptions): OnboardingApiClient {
  const baseUrl = options.baseUrl?.replace(/\/$/, "") ?? "";
  return {
    authenticateTelegram: (initData) => requestJson<AuthSessionResponse>(options.fetch, `${baseUrl}/api/v1/auth/telegram`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ init_data: initData })
    }),
    fetchMe: () => requestJson<CurrentAccountCharacterResponse>(options.fetch, `${baseUrl}/api/v1/me`, {
      method: "GET",
      credentials: "include"
    }),
    fetchOnboardingState: () => requestJson<OnboardingStateResponse>(options.fetch, `${baseUrl}/api/v1/onboarding/state`, {
      method: "GET",
      credentials: "include"
    }),
    updateProfile: (request) => requestJson<CharacterProfileResponse>(options.fetch, `${baseUrl}/api/v1/characters/me/profile`, {
      method: "PATCH",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request)
    }),
    setGeoConsent: (request) => requestJson<OnboardingStateResponse>(options.fetch, `${baseUrl}/api/v1/characters/me/geo-consent`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request)
    })
  };
}

export function renderOnboardingHtml(state: OnboardingFlowState): string {
  const steps = state.steps
    .map((step) => `<li class="synaps-onboarding__step" data-step="${step.id}" data-state="${step.state}">${escapeHtml(step.title)}</li>`)
    .join("");
  const profilePanel = renderProfilePanel(state);
  const geoPanel = renderGeoPanel(state);
  const statusPanel = renderStatusPanel(state);
  const error = state.error
    ? `<aside class="synaps-onboarding__error" data-testid="onboarding-error">${escapeHtml(state.error.message)}</aside>`
    : "";
  const actionText = state.mapAccess === "allowed" ? "На карту" : actionTextForStep(state.currentStep);

  return `<main class="synaps-onboarding synaps-onboarding--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}" data-map-access="${state.mapAccess}" data-current-step="${state.currentStep}"><header class="synaps-onboarding__hero"><span>Synaps Mini App</span><h1>Войти на живую карту района</h1><p>Сначала короткий вход: Telegram session, профиль, согласие на гео и стартовый статус.</p></header><ol class="synaps-onboarding__steps" aria-label="Onboarding steps">${steps}</ol>${error}${profilePanel}${geoPanel}${statusPanel}<footer class="synaps-onboarding__action"><button data-testid="onboarding-primary-action"${state.mapAccess === "blocked" ? " aria-disabled=\"true\"" : ""}>${escapeHtml(actionText)}</button></footer></main>`;
}

export const onboardingCss = `
.synaps-onboarding{min-height:100svh;box-sizing:border-box;background:radial-gradient(circle at 50% -10%,#23483d 0,#0b1512 44%,#050807 100%);color:#f4f7f2;font:500 15px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:calc(env(safe-area-inset-top,0px) + 18px) 14px calc(env(safe-area-inset-bottom,0px) + 88px)}
.synaps-onboarding__hero{display:grid;gap:8px;margin-bottom:16px}.synaps-onboarding__hero span{color:#9bd8b5;font-size:12px;text-transform:uppercase;letter-spacing:.13em}.synaps-onboarding__hero h1{max-width:480px;margin:0;font-size:34px;line-height:.98;letter-spacing:-.055em}.synaps-onboarding__hero p{max-width:420px;margin:0;color:#bbcac4}
.synaps-onboarding__steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:0 0 14px;padding:0;list-style:none}.synaps-onboarding__step{min-height:38px;border:1px solid rgba(244,247,242,.13);border-radius:14px;padding:8px;background:rgba(244,247,242,.055);font-size:12px;color:#aab8b2}.synaps-onboarding__step[data-state="current"]{background:#9bd8b5;color:#07100d}.synaps-onboarding__step[data-state="done"]{border-color:rgba(155,216,181,.5);color:#dff5e8}
.synaps-onboarding__panel{border:1px solid rgba(244,247,242,.13);border-radius:24px;background:rgba(8,17,15,.78);box-shadow:0 20px 70px rgba(0,0,0,.28);padding:14px;margin-top:10px}.synaps-onboarding__panel h2{margin:0 0 8px;font-size:20px;letter-spacing:-.025em}.synaps-onboarding__panel p{margin:0;color:#b9c7c1}.synaps-onboarding__fields{display:grid;gap:9px;margin-top:12px}.synaps-onboarding__fields label{display:grid;gap:5px;color:#9aa9a3;font-size:12px}.synaps-onboarding__fields input,.synaps-onboarding__fields select{min-height:44px;border:1px solid rgba(244,247,242,.14);border-radius:14px;background:rgba(244,247,242,.06);color:#f4f7f2;padding:0 12px;font:inherit}.synaps-onboarding__chips{display:flex;gap:8px;overflow:auto;margin-top:12px}.synaps-onboarding__chip{border-radius:999px;border:1px solid rgba(244,247,242,.14);padding:9px 12px;background:rgba(244,247,242,.06);white-space:nowrap}.synaps-onboarding__earth{width:88px;height:88px;margin:8px auto 10px;border-radius:999px;background:radial-gradient(circle at 35% 30%,#9bd8b5 0 9%,#4da676 10% 22%,#2e6d72 23% 54%,#143135 55%);box-shadow:0 0 0 12px rgba(155,216,181,.08);animation:synaps-earth-away 1.8s ease-in-out infinite}.synaps-onboarding__denied{color:#ffd98a!important;text-align:center;font-weight:750}.synaps-onboarding__error{margin:10px 0;border:1px solid rgba(255,217,138,.34);border-radius:16px;background:rgba(255,217,138,.08);color:#ffd98a;padding:10px 12px}.synaps-onboarding__action{position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(to top,#050807 78%,rgba(5,8,7,0));box-sizing:border-box}.synaps-onboarding__action button{width:100%;min-height:52px;border:0;border-radius:17px;background:#9bd8b5;color:#07100d;font:760 15px/1 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}.synaps-onboarding__action button[aria-disabled="true"]{background:#2b3833;color:#7e8d86}
@media (min-width:720px){.synaps-onboarding{padding-left:28px;padding-right:28px}.synaps-onboarding__panel{max-width:560px}.synaps-onboarding__action{left:28px;right:auto;width:420px;background:none}.synaps-onboarding__hero h1{font-size:48px}}
@keyframes synaps-earth-away{0%,100%{transform:translateX(0) scale(1);opacity:1}50%{transform:translateX(18px) scale(.84);opacity:.68}}
`;

export function createSafeMockOnboardingClient(options: {
  readonly auth?: AuthSessionResponse;
  readonly me?: CurrentAccountCharacterResponse;
  readonly onboarding?: OnboardingStateResponse;
} = {}): OnboardingApiClient {
  const auth = options.auth ?? {
    account_id: "account-1",
    character_id: "character-1",
    session: "cookie",
    expires_at: "2026-04-30T06:00:00.000Z"
  };
  let me = options.me ?? {
    account_id: auth.account_id,
    character: auth.character_id ? {
      character_id: auth.character_id,
      nickname: "",
      gender: null,
      avatar_url: null
    } : null
  };
  let onboarding = options.onboarding ?? { completed: false, missing_fields: ["gender", "geo_consent", "starting_status"] };

  return {
    authenticateTelegram: async () => auth,
    fetchMe: async () => me,
    fetchOnboardingState: async () => onboarding,
    updateProfile: async (request) => {
      const characterId = me.character?.character_id ?? "character-1";
      const response = {
        character_id: characterId,
        nickname: request.nickname.trim(),
        gender: request.gender,
        avatar_url: request.avatar_url?.trim() || `preset:${request.gender}:wanderer`
      } as const;
      me = { account_id: me.account_id, character: response };
      onboarding = recomputeOnboarding(onboarding, "gender");
      return response;
    },
    setGeoConsent: async (request) => {
      onboarding = request.granted
        ? recomputeOnboarding(onboarding, "geo_consent")
        : { completed: false, missing_fields: [...new Set<OnboardingRequiredField>([...onboarding.missing_fields, "geo_consent"])] };
      return onboarding;
    }
  };
}

export class OnboardingClientError extends Error {
  readonly code: string;

  constructor(code: string, message = onboardingGenericErrorText) {
    super(message);
    this.name = "OnboardingClientError";
    this.code = code;
  }
}

function pickCurrentStep(sessionStatus: OnboardingSessionStatus, missingFields: Set<OnboardingRequiredField>, completed: boolean): OnboardingStepId {
  if (sessionStatus !== "authenticated") {
    return "auth";
  }
  if (missingFields.has("gender")) {
    return "profile";
  }
  if (missingFields.has("geo_consent")) {
    return "geo_consent";
  }
  if (missingFields.has("starting_status")) {
    return "starting_status";
  }
  return completed ? "complete" : "starting_status";
}

function createStepViewModels(currentStep: OnboardingStepId, completed: boolean, sessionStatus: OnboardingSessionStatus): readonly OnboardingStepViewModel[] {
  const steps: readonly { readonly id: OnboardingStepId; readonly title: string }[] = [
    { id: "auth", title: "Telegram" },
    { id: "profile", title: "Профиль" },
    { id: "geo_consent", title: "Гео" },
    { id: "starting_status", title: "Статус" }
  ];
  const currentIndex = steps.findIndex((step) => step.id === currentStep);
  return steps.map((step, index) => ({
    ...step,
    state: completed || index < currentIndex || (step.id === "auth" && sessionStatus === "authenticated") ? "done" : index === currentIndex ? "current" : "locked"
  }));
}

function renderProfilePanel(state: OnboardingFlowState): string {
  const gender = state.profile.gender ?? "";
  return `<section class="synaps-onboarding__panel" data-testid="onboarding-profile"><h2>Профиль персонажа</h2><p>Ник и пол нужны до выхода на карту. Bot-пол доступен только системным ролям.</p><div class="synaps-onboarding__fields"><label>Ник<input name="nickname" value="${escapeHtml(state.profile.nickname)}" autocomplete="nickname"></label><label>Пол<select name="gender"><option value="">Выбрать</option><option value="male"${gender === "male" ? " selected" : ""}>male</option><option value="female"${gender === "female" ? " selected" : ""}>female</option></select></label></div></section>`;
}

function renderGeoPanel(state: OnboardingFlowState): string {
  const denial = state.geoConsent.denied
    ? `<div class="synaps-onboarding__earth" aria-hidden="true"></div><p class="synaps-onboarding__denied" data-testid="geo-denial-text">${escapeHtml(state.geoConsent.denialText)}</p>`
    : `<p>Мы не выполняем точное действие сейчас. Это только согласие на будущие backend-authoritative geo checks.</p>`;
  return `<section class="synaps-onboarding__panel" data-testid="onboarding-geo"><h2>Геолокация</h2>${denial}<div class="synaps-onboarding__chips"><span class="synaps-onboarding__chip">display_location для карты</span><span class="synaps-onboarding__chip">verified_location только на сервере</span></div></section>`;
}

function renderStatusPanel(state: OnboardingFlowState): string {
  return `<section class="synaps-onboarding__panel" data-testid="onboarding-status"><h2>Стартовый статус</h2><p>Без стартового статуса карта заблокирована.</p><div class="synaps-onboarding__chips"><span class="synaps-onboarding__chip">${escapeHtml(state.startingStatus.selectedText)}</span></div></section>`;
}

function actionTextForStep(step: OnboardingStepId): string {
  switch (step) {
    case "auth":
      return "Войти через Telegram";
    case "profile":
      return "Сохранить профиль";
    case "geo_consent":
      return "Разрешить гео";
    case "starting_status":
      return "Выбрать статус";
    case "complete":
      return "На карту";
  }
}

async function requestJson<T>(fetchImpl: typeof fetch, url: string, init: RequestInit): Promise<T> {
  const response = await fetchImpl(url, init);
  const body = await response.json().catch(() => null) as unknown;
  if (!response.ok) {
    throw safeClientError(body);
  }
  return body as T;
}

function safeClientError(body: unknown): OnboardingClientError {
  if (isErrorEnvelope(body)) {
    return new OnboardingClientError(body.error.code, body.error.message || onboardingGenericErrorText);
  }
  return new OnboardingClientError("REQUEST_FAILED", onboardingGenericErrorText);
}

function isErrorEnvelope(value: unknown): value is { readonly error: { readonly code: string; readonly message: string } } {
  return typeof value === "object"
    && value !== null
    && "error" in value
    && typeof (value as { readonly error?: { readonly code?: unknown; readonly message?: unknown } }).error?.code === "string"
    && typeof (value as { readonly error?: { readonly code?: unknown; readonly message?: unknown } }).error?.message === "string";
}

function recomputeOnboarding(state: OnboardingStateResponse, resolved: OnboardingRequiredField): OnboardingStateResponse {
  const missingFields = state.missing_fields.filter((field) => field !== resolved);
  return { completed: missingFields.length === 0, missing_fields: missingFields };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

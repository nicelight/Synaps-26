export const friendshipRequiredPublicMessages = 10;
export const friendshipHandshakeDistanceMeters = 5;
export const friendshipHandshakeFreshnessSeconds = 10;

export type FriendshipButtonState = "locked" | "progress_unlocked" | "request_pending" | "established";
export type FriendshipRequestState = "waiting_counterpart" | "established" | "expired" | "failed";
export type FriendshipFeedbackKind = "idle" | "sent" | "denied";
export type FriendshipAdminRole = "user" | "moderator" | "role_admin" | "super_admin";

const friendshipHandshakeUnlockBrand: unique symbol = Symbol("friendshipHandshakeUnlockToken");

export interface FriendshipProgressDto {
  readonly target_character_id: string;
  readonly target_nickname?: string | null;
  readonly chat_id?: string | null;
  readonly eligible_chat_id?: string | null;
  readonly first_character_message_count: number;
  readonly second_character_message_count: number;
  readonly required_message_count: typeof friendshipRequiredPublicMessages;
  readonly unlocked: boolean;
  readonly button_state: FriendshipButtonState;
  readonly revision: string;
}

export interface FriendshipProgressResponse {
  readonly progress: FriendshipProgressDto;
}

export interface FriendshipRequestDto {
  readonly request_id: string;
  readonly target_character_id: string;
  readonly target_nickname?: string | null;
  readonly state: FriendshipRequestState;
  readonly action_required_by_character_id?: string | null;
  readonly expires_at?: string | null;
  readonly created_at: string;
  readonly revision: string;
}

export interface FriendshipRequestResponse {
  readonly request: FriendshipRequestDto;
  readonly idempotency: {
    readonly operation_id: string;
    readonly replayed: boolean;
  };
}

export interface FriendshipDto {
  readonly friendship_id: string;
  readonly friend_character_id: string;
  readonly friend_nickname?: string | null;
  readonly state: "established";
  readonly revision: string;
}

export interface FriendshipResponse {
  readonly friendship: FriendshipDto;
  readonly idempotency: {
    readonly operation_id: string;
    readonly replayed: boolean;
  };
}

export interface FriendsResponse {
  readonly friends: readonly FriendshipDto[];
}

export interface CreateFriendshipRequest {
  readonly operation_id: string;
  readonly request_id: string;
  readonly target_character_id: string;
  readonly chat_id: string;
}

export interface ConfirmFriendshipRequest {
  readonly operation_id: string;
}

export interface RemoveFriendRequest {
  readonly operation_id: string;
  readonly reason_code: "admin_contract_only" | "premium_self_remove";
}

export interface FriendshipClient {
  readonly fetchProgress: (targetCharacterId: string, chatId: string) => Promise<FriendshipProgressResponse>;
  readonly fetchFriends: () => Promise<FriendsResponse>;
  readonly createFriendshipRequest: (request: CreateFriendshipRequest) => Promise<FriendshipRequestResponse>;
  readonly confirmFriendshipRequest: (requestId: string, request: ConfirmFriendshipRequest) => Promise<FriendshipResponse>;
}

export interface FriendshipAdminRemovalClient {
  readonly removeFriend: (friendCharacterId: string, request: RemoveFriendRequest) => Promise<FriendshipResponse>;
}

export interface FriendshipInput {
  readonly progress: FriendshipProgressResponse;
  readonly pendingRequest?: FriendshipRequestDto | null;
  readonly friends?: FriendsResponse | null;
  readonly currentCharacterId: string;
  readonly userPremium: boolean;
  readonly adminRole?: FriendshipAdminRole;
  readonly adminRemovalBackendEnabled?: boolean;
  readonly feedback?: FriendshipFeedback | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface FriendshipState {
  readonly screen: "friendship";
  readonly title: string;
  readonly progress: FriendshipProgressViewModel;
  readonly cta: FriendshipCtaViewModel;
  readonly handshake: FriendshipHandshakeViewModel;
  readonly removal: FriendshipRemovalViewModel;
  readonly feedback: FriendshipFeedback;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface FriendshipProgressViewModel {
  readonly targetCharacterId: string;
  readonly targetLabel: string;
  readonly firstCountText: string;
  readonly secondCountText: string;
  readonly requirementText: string;
  readonly unlocked: boolean;
  readonly eligibleChatId: string | null;
}

export interface FriendshipCtaViewModel {
  readonly label: string;
  readonly enabled: boolean;
  readonly state: FriendshipButtonState;
  readonly reason: string | null;
  readonly contract: {
    readonly createEndpoint: "/api/v1/friendship/requests";
    readonly confirmEndpoint: "/api/v1/friendship/requests/{request_id}/confirm";
    readonly requiresOperationId: true;
    readonly createRequestFields: readonly ["operation_id", "request_id", "target_character_id", "chat_id"];
    readonly confirmRequestFields: readonly ["operation_id"];
  };
}

export interface FriendshipHandshakeViewModel {
  readonly visible: boolean;
  readonly requestId: string | null;
  readonly state: FriendshipRequestState | "none";
  readonly statusText: string;
  readonly distanceText: string;
  readonly freshnessText: string;
  readonly expiresText: string | null;
  readonly actionRequired: boolean;
}

export interface FriendshipRemovalViewModel {
  readonly selfRemoveLabel: string;
  readonly selfRemoveEnabled: boolean;
  readonly selfRemoveReason: string | null;
  readonly adminHook: FriendshipAdminRemovalHook;
}

export interface FriendshipAdminRemovalHook {
  readonly endpoint: "/api/v1/friends/{friend_character_id}/remove";
  readonly requiresOperationId: true;
  readonly requestFields: readonly ["operation_id", "reason_code"];
  readonly enabled: boolean;
  readonly roleAllowed: boolean;
  readonly backendEnabled: boolean;
  readonly reason: string;
}

export interface FriendshipFeedback {
  readonly kind: FriendshipFeedbackKind;
  readonly text: string;
  readonly animation: "none" | "friendship-denied-pulse";
  readonly code: string | null;
}

export interface StartFriendshipHandshakeCommand {
  readonly client: FriendshipClient;
  readonly operationId: string;
  readonly requestId: string;
  readonly targetCharacterId: string;
  readonly unlock: FriendshipHandshakeUnlockToken | null;
}

export interface ConfirmFriendshipHandshakeCommand {
  readonly client: FriendshipClient;
  readonly operationId: string;
  readonly requestId: string;
}

export interface AdminRemoveFriendCommand {
  readonly client: FriendshipAdminRemovalClient;
  readonly hook: FriendshipAdminRemovalHook;
  readonly friendCharacterId: string;
  readonly operationId: string;
}

export interface FriendshipHandshakeUnlockToken {
  readonly [friendshipHandshakeUnlockBrand]: true;
  readonly source: "friendship-progress-unlock";
  readonly buttonState: "progress_unlocked";
  readonly unlocked: true;
  readonly chatId: string;
  readonly targetCharacterId: string;
}

export type FriendshipCommandResult<TResponse> =
  | {
      readonly ok: true;
      readonly response: TResponse;
      readonly feedback: FriendshipFeedback;
    }
  | {
      readonly ok: false;
      readonly feedback: FriendshipFeedback;
    };

export const friendshipCopy = {
  locked: "Дружба откроется после 10 сообщений от каждого в одной публичной поляне.",
  unlocked: "Прогресс готов. Подтвердите дружбу рядом друг с другом.",
  pending: "Ждем второе подтверждение рядом. Окно короткое, не отходите.",
  established: "Вы друзья. Связь учитывается для семейного прогресса.",
  distance: "Подтверждение проходит только на расстоянии до 5 м.",
  freshness: "Нужна свежая серверная проверка геопозиции не старше 10 сек.",
  noDirectGeo: "Клиент не отправляет точные координаты: решение принимает backend по verified location.",
  nonPremiumRemoveDenied: "Самостоятельное удаление друга недоступно без premium. Нужен admin path.",
  adminHookDisabled: "Admin removal hook задан контрактом, но отключен до backend/admin foundation."
} as const;

export function createFriendshipState(input: FriendshipInput): FriendshipState {
  const progress = input.progress.progress;
  const targetLabel = progress.target_nickname ?? "Игрок рядом";
  const pendingRequest = input.pendingRequest ?? null;
  const hook = createFriendshipAdminRemovalHook({
    role: input.adminRole ?? "user",
    backendEnabled: input.adminRemovalBackendEnabled === true
  });
  const established = input.friends?.friends.some((friend) => friend.friend_character_id === progress.target_character_id) ?? false;
  const buttonState = established ? "established" : progress.button_state;

  return {
    screen: "friendship",
    title: `Дружба с ${targetLabel}`,
    progress: {
      targetCharacterId: progress.target_character_id,
      targetLabel,
      firstCountText: `${clampProgressCount(progress.first_character_message_count)}/${friendshipRequiredPublicMessages} ваших сообщений`,
      secondCountText: `${clampProgressCount(progress.second_character_message_count)}/${friendshipRequiredPublicMessages} сообщений собеседника`,
      requirementText: progress.unlocked ? friendshipCopy.unlocked : friendshipCopy.locked,
      unlocked: progress.unlocked,
      eligibleChatId: progress.eligible_chat_id ?? null
    },
    cta: {
      label: labelForButtonState(buttonState),
      enabled: buttonState === "progress_unlocked" && Boolean(progress.eligible_chat_id),
      state: buttonState,
      reason: reasonForButtonState(buttonState, progress.eligible_chat_id ?? null),
      contract: {
        createEndpoint: "/api/v1/friendship/requests",
        confirmEndpoint: "/api/v1/friendship/requests/{request_id}/confirm",
        requiresOperationId: true,
        createRequestFields: ["operation_id", "request_id", "target_character_id", "chat_id"],
        confirmRequestFields: ["operation_id"]
      }
    },
    handshake: toHandshakeViewModel(pendingRequest, input.currentCharacterId),
    removal: {
      selfRemoveLabel: "Удалить друга",
      selfRemoveEnabled: input.userPremium && established,
      selfRemoveReason: input.userPremium ? null : friendshipCopy.nonPremiumRemoveDenied,
      adminHook: hook
    },
    feedback: input.feedback ?? idleFeedback,
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    },
    diagnostics: diagnosticsForInput(input)
  };
}

export async function startFriendshipHandshake(command: StartFriendshipHandshakeCommand): Promise<FriendshipCommandResult<FriendshipRequestResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", "operation_id обязателен для запроса дружбы.") };
  }
  if (!isValidFriendshipHandshakeUnlock(command.unlock, command.targetCharacterId)) {
    return { ok: false, feedback: deniedFeedback("FRIENDSHIP_NOT_IN_SAME_GLADE_CHAT", friendshipCopy.locked) };
  }

  try {
    const response = await command.client.createFriendshipRequest({
      operation_id: command.operationId,
      request_id: command.requestId,
      target_character_id: command.targetCharacterId,
      chat_id: command.unlock.chatId
    });
    return {
      ok: true,
      response,
      feedback: {
        kind: "sent",
        text: `${friendshipCopy.pending} ${friendshipCopy.distance}`,
        animation: "none",
        code: null
      }
    };
  } catch (error) {
    const code = error instanceof FriendshipClientError ? error.code : "FRIENDSHIP_PROGRESS_INSUFFICIENT";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function confirmFriendshipHandshake(command: ConfirmFriendshipHandshakeCommand): Promise<FriendshipCommandResult<FriendshipResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", "operation_id обязателен для подтверждения дружбы.") };
  }

  try {
    const response = await command.client.confirmFriendshipRequest(command.requestId, {
      operation_id: command.operationId
    });
    return {
      ok: true,
      response,
      feedback: {
        kind: "sent",
        text: friendshipCopy.established,
        animation: "none",
        code: null
      }
    };
  } catch (error) {
    const code = error instanceof FriendshipClientError ? error.code : "HANDSHAKE_DISTANCE_REQUIRED";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export function createFriendshipAdminRemovalHook(input: {
  readonly role: FriendshipAdminRole;
  readonly backendEnabled: boolean;
}): FriendshipAdminRemovalHook {
  const roleAllowed = input.role === "role_admin" || input.role === "super_admin";
  return {
    endpoint: "/api/v1/friends/{friend_character_id}/remove",
    requiresOperationId: true,
    requestFields: ["operation_id", "reason_code"],
    enabled: false,
    roleAllowed,
    backendEnabled: false,
    reason: roleAllowed
      ? friendshipCopy.adminHookDisabled
      : "Admin removal requires role_admin or super_admin and remains deny-by-default."
  };
}

export function createFriendshipHandshakeUnlockToken(state: FriendshipState): FriendshipHandshakeUnlockToken | null {
  if (!state.cta.enabled || state.cta.state !== "progress_unlocked" || !state.progress.unlocked || !state.progress.eligibleChatId) {
    return null;
  }

  return {
    [friendshipHandshakeUnlockBrand]: true,
    source: "friendship-progress-unlock",
    buttonState: "progress_unlocked",
    unlocked: true,
    chatId: state.progress.eligibleChatId,
    targetCharacterId: state.progress.targetCharacterId
  };
}

export async function removeFriendViaAdminHook(command: AdminRemoveFriendCommand): Promise<FriendshipCommandResult<FriendshipResponse>> {
  if (!command.hook.enabled) {
    return { ok: false, feedback: deniedFeedback("ADMIN_REMOVAL_DISABLED", command.hook.reason) };
  }
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", "operation_id обязателен для удаления дружбы.") };
  }

  try {
    const response = await command.client.removeFriend(command.friendCharacterId, {
      operation_id: command.operationId,
      reason_code: "admin_contract_only"
    });
    return {
      ok: true,
      response,
      feedback: {
        kind: "sent",
        text: "Admin removal command sent through explicit contract hook.",
        animation: "none",
        code: null
      }
    };
  } catch (error) {
    const code = error instanceof FriendshipClientError ? error.code : "ADMIN_ONLY";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export function renderFriendshipHtml(state: FriendshipState): string {
  const progressRows = [state.progress.firstCountText, state.progress.secondCountText]
    .map((text) => `<li>${escapeHtml(text)}</li>`)
    .join("");
  const handshake = state.handshake.visible
    ? `<section class="synaps-friendship__handshake" data-testid="friendship-handshake"><p>${escapeHtml(state.handshake.statusText)}</p><small>${escapeHtml(state.handshake.distanceText)}</small><small>${escapeHtml(state.handshake.freshnessText)}</small>${state.handshake.expiresText ? `<time>${escapeHtml(state.handshake.expiresText)}</time>` : ""}</section>`
    : `<section class="synaps-friendship__handshake" data-testid="friendship-handshake"><p>${escapeHtml(friendshipCopy.noDirectGeo)}</p><small>${escapeHtml(friendshipCopy.distance)}</small><small>${escapeHtml(friendshipCopy.freshness)}</small></section>`;
  const feedback = state.feedback.kind === "idle" ? "" : `<p class="synaps-friendship__feedback" data-testid="friendship-feedback">${escapeHtml(state.feedback.text)}</p>`;

  return `<main class="synaps-friendship${state.viewport.mobile ? " synaps-friendship--mobile" : ""}" data-testid="friendship-screen">
  <header class="synaps-friendship__header">
    <span>Friendship</span>
    <h1>${escapeHtml(state.title)}</h1>
    <p>${escapeHtml(state.progress.requirementText)}</p>
  </header>
  <section class="synaps-friendship__progress" data-testid="friendship-progress">
    <h2>Прогресс публичной поляны</h2>
    <ul>${progressRows}</ul>
  </section>
  ${handshake}
  <section class="synaps-friendship__removal" data-testid="friendship-removal-hook">
    <p>${escapeHtml(state.removal.selfRemoveReason ?? "Premium self-remove uses the same operation_id contract.")}</p>
    <small>${escapeHtml(state.removal.adminHook.reason)}</small>
  </section>
  ${feedback}
  <footer class="synaps-friendship__action">
    <button type="button" data-testid="friendship-cta"${state.cta.enabled ? "" : " disabled"}>${escapeHtml(state.cta.label)}</button>
    <small>${escapeHtml(state.cta.reason ?? friendshipCopy.noDirectGeo)}</small>
  </footer>
</main>`;
}

export class FriendshipClientError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FriendshipClientError";
  }
}

export function createSafeMockFriendshipClient(input: {
  readonly progress?: FriendshipProgressResponse;
  readonly friends?: FriendsResponse;
  readonly request?: FriendshipRequestDto;
  readonly friendship?: FriendshipDto;
} = {}): FriendshipClient {
  const progress = input.progress ?? safeMockLockedFriendshipProgress;
  const request = input.request ?? safeMockFriendshipRequest;
  const friendship = input.friendship ?? safeMockFriendship;
  return {
    fetchProgress: async () => progress,
    fetchFriends: async () => input.friends ?? { friends: [] },
    createFriendshipRequest: async (requestCommand) => ({
      request: {
        ...request,
        request_id: requestCommand.request_id,
        target_character_id: requestCommand.target_character_id
      },
      idempotency: {
        operation_id: requestCommand.operation_id,
        replayed: false
      }
    }),
    confirmFriendshipRequest: async (_requestId, requestCommand) => ({
      friendship,
      idempotency: {
        operation_id: requestCommand.operation_id,
        replayed: false
      }
    })
  };
}

export const safeMockLockedFriendshipProgress: FriendshipProgressResponse = {
  progress: {
    target_character_id: "00000000-0000-4000-8000-000000008102",
    target_nickname: "Лиса",
    chat_id: "00000000-0000-4000-8000-000000005101",
    eligible_chat_id: null,
    first_character_message_count: 9,
    second_character_message_count: 10,
    required_message_count: friendshipRequiredPublicMessages,
    unlocked: false,
    button_state: "locked",
    revision: "1"
  }
};

export const safeMockUnlockedFriendshipProgress: FriendshipProgressResponse = {
  progress: {
    target_character_id: "00000000-0000-4000-8000-000000008102",
    target_nickname: "Лиса",
    chat_id: "00000000-0000-4000-8000-000000005101",
    eligible_chat_id: "00000000-0000-4000-8000-000000005101",
    first_character_message_count: 10,
    second_character_message_count: 10,
    required_message_count: friendshipRequiredPublicMessages,
    unlocked: true,
    button_state: "progress_unlocked",
    revision: "2"
  }
};

export const safeMockFriendshipRequest: FriendshipRequestDto = {
  request_id: "00000000-0000-4000-8000-000000008201",
  target_character_id: "00000000-0000-4000-8000-000000008102",
  target_nickname: "Лиса",
  state: "waiting_counterpart",
  action_required_by_character_id: "00000000-0000-4000-8000-000000008102",
  expires_at: "2026-04-29T10:00:10.000Z",
  created_at: "2026-04-29T10:00:00.000Z",
  revision: "3"
};

export const safeMockFriendship: FriendshipDto = {
  friendship_id: "00000000-0000-4000-8000-000000008301",
  friend_character_id: "00000000-0000-4000-8000-000000008102",
  friend_nickname: "Лиса",
  state: "established",
  revision: "4"
};

export const friendshipCss = `
.synaps-friendship {
  min-height: 100svh;
  box-sizing: border-box;
  padding: max(16px, env(safe-area-inset-top)) 16px max(18px, env(safe-area-inset-bottom));
  background: var(--tg-theme-bg-color, #f7f4ee);
  color: var(--tg-theme-text-color, #151515);
  font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.synaps-friendship__header { display: grid; gap: 8px; padding: 8px 0 18px; }
.synaps-friendship__header span { color: var(--tg-theme-hint-color, #746f68); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; }
.synaps-friendship__header h1 { margin: 0; font-size: clamp(26px, 8vw, 38px); line-height: 1.02; }
.synaps-friendship__header p, .synaps-friendship__progress p { margin: 0; color: var(--tg-theme-hint-color, #5f5a53); }
.synaps-friendship__progress, .synaps-friendship__handshake, .synaps-friendship__removal { padding: 16px 0; border-top: 1px solid rgba(21, 21, 21, .11); }
.synaps-friendship__progress h2 { margin: 0 0 10px; font-size: 15px; }
.synaps-friendship__progress ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 7px; }
.synaps-friendship__progress li { font-size: 17px; }
.synaps-friendship__handshake { display: grid; gap: 6px; }
.synaps-friendship__handshake p { margin: 0; font-weight: 650; }
.synaps-friendship__handshake small, .synaps-friendship__removal small, .synaps-friendship__action small { color: var(--tg-theme-hint-color, #5f5a53); }
.synaps-friendship__feedback { padding: 10px 0; animation: synaps-friendship-denied .18s ease-out; }
.synaps-friendship__action { position: sticky; bottom: 0; display: grid; gap: 8px; padding-top: 14px; background: linear-gradient(180deg, rgba(247,244,238,0), var(--tg-theme-bg-color, #f7f4ee) 28%); }
.synaps-friendship__action button { min-height: 48px; border: 0; border-radius: 999px; background: var(--tg-theme-button-color, #25211d); color: var(--tg-theme-button-text-color, #fff); font-weight: 700; }
.synaps-friendship__action button:disabled { opacity: .48; }
@keyframes synaps-friendship-denied { from { transform: translateY(2px); opacity: .72; } to { transform: translateY(0); opacity: 1; } }
`;

const idleFeedback: FriendshipFeedback = {
  kind: "idle",
  text: "",
  animation: "none",
  code: null
};

function toHandshakeViewModel(request: FriendshipRequestDto | null, currentCharacterId: string): FriendshipHandshakeViewModel {
  if (!request) {
    return {
      visible: false,
      requestId: null,
      state: "none",
      statusText: friendshipCopy.noDirectGeo,
      distanceText: friendshipCopy.distance,
      freshnessText: friendshipCopy.freshness,
      expiresText: null,
      actionRequired: false
    };
  }
  const actionRequired = request.action_required_by_character_id === currentCharacterId;
  return {
    visible: true,
    requestId: request.request_id,
    state: request.state,
    statusText: statusTextForRequest(request, actionRequired),
    distanceText: friendshipCopy.distance,
    freshnessText: friendshipCopy.freshness,
    expiresText: request.expires_at ? `Истекает: ${request.expires_at}` : null,
    actionRequired
  };
}

function statusTextForRequest(request: FriendshipRequestDto, actionRequired: boolean): string {
  if (request.state === "established") {
    return friendshipCopy.established;
  }
  if (request.state === "expired") {
    return "Окно подтверждения истекло. Запросите дружбу заново рядом друг с другом.";
  }
  if (request.state === "failed") {
    return "Подтверждение не прошло: проверьте расстояние и свежесть геопозиции.";
  }
  return actionRequired ? "Подтвердите сейчас, если вы рядом." : friendshipCopy.pending;
}

function labelForButtonState(state: FriendshipButtonState): string {
  if (state === "established") {
    return "Уже друзья";
  }
  if (state === "request_pending") {
    return "Ожидаем подтверждение";
  }
  if (state === "progress_unlocked") {
    return "Подтвердить дружбу";
  }
  return "Дружба закрыта";
}

function reasonForButtonState(state: FriendshipButtonState, eligibleChatId: string | null): string | null {
  if (state === "progress_unlocked" && eligibleChatId) {
    return friendshipCopy.noDirectGeo;
  }
  if (state === "established") {
    return friendshipCopy.established;
  }
  if (state === "request_pending") {
    return friendshipCopy.pending;
  }
  return friendshipCopy.locked;
}

function deniedFeedback(code: string, text: string): FriendshipFeedback {
  return {
    kind: "denied",
    text,
    animation: "friendship-denied-pulse",
    code
  };
}

function deniedTextForErrorCode(code: string): string {
  if (code === "HANDSHAKE_DISTANCE_REQUIRED") {
    return friendshipCopy.distance;
  }
  if (code === "LOCATION_FRESHNESS_REQUIRED") {
    return friendshipCopy.freshness;
  }
  if (code === "FRIEND_REMOVE_PREMIUM_REQUIRED") {
    return friendshipCopy.nonPremiumRemoveDenied;
  }
  if (code === "ADMIN_ONLY" || code === "ADMIN_REMOVAL_DISABLED") {
    return friendshipCopy.adminHookDisabled;
  }
  return friendshipCopy.locked;
}

function diagnosticsForInput(input: FriendshipInput): readonly string[] {
  const progress = input.progress.progress;
  const diagnostics: string[] = [];
  if (progress.required_message_count !== friendshipRequiredPublicMessages) {
    diagnostics.push("friendship-progress-required-count-contract-mismatch");
  }
  if (progress.unlocked && !progress.eligible_chat_id) {
    diagnostics.push("friendship-unlocked-without-eligible-chat");
  }
  if (input.adminRemovalBackendEnabled && input.adminRole !== "role_admin" && input.adminRole !== "super_admin") {
    diagnostics.push("friendship-admin-removal-backend-enabled-without-role");
  }
  if (input.adminRemovalBackendEnabled) {
    diagnostics.push("friendship-admin-removal-backend-foundation-absent");
  }
  return diagnostics;
}

function isValidFriendshipHandshakeUnlock(unlock: FriendshipHandshakeUnlockToken | null, targetCharacterId: string): unlock is FriendshipHandshakeUnlockToken {
  return Boolean(
    unlock &&
      unlock.source === "friendship-progress-unlock" &&
      unlock[friendshipHandshakeUnlockBrand] === true &&
      unlock.buttonState === "progress_unlocked" &&
      unlock.unlocked === true &&
      unlock.chatId &&
      unlock.targetCharacterId === targetCharacterId
  );
}

function clampProgressCount(value: number): number {
  return Math.min(Math.max(0, value), friendshipRequiredPublicMessages);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

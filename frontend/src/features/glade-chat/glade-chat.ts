export const gladeChatMessageMaxLength = 4096;
export const gladeMediaTtlMilliseconds = 5 * 60 * 1000;
export const gladePinLimitPerPlayer = 5;

export type GladeChatLifecycleState = "draft" | "active" | "close_prompt" | "ended";
export type GladeMessageType = "text" | "media";
export type GladeSendFeedbackKind = "idle" | "sent" | "denied";

export interface VisibleGladeChatDto {
  readonly chat_id: string;
  readonly title?: string | null;
  readonly state: GladeChatLifecycleState;
  readonly participant_count: number;
  readonly last_preview?: string | null;
  readonly marker?: GladeChatMarkerDto | null;
  readonly revision: string;
}

export interface GladeChatMarkerDto {
  readonly marker_id: string;
  readonly label: string;
  readonly screen_x_percent?: number | null;
  readonly screen_y_percent?: number | null;
}

export interface VisibleGladeChatsResponse {
  readonly chats: readonly VisibleGladeChatDto[];
}

export interface GladeChatDetailsResponse {
  readonly chat: GladeChatDto;
  readonly participants: readonly GladeParticipantDto[];
}

export interface GladeChatDto {
  readonly chat_id: string;
  readonly title?: string | null;
  readonly state: GladeChatLifecycleState;
  readonly participant_count: number;
  readonly viewer_role: "reader" | "member" | "guard" | "leader" | "retained";
  readonly pinned_count_for_viewer?: number | null;
  readonly close_prompt?: {
    readonly started_at: string;
    readonly closes_at: string;
  } | null;
  readonly marker?: GladeChatMarkerDto | null;
  readonly revision: string;
}

export interface GladeParticipantDto {
  readonly character_id: string;
  readonly nickname?: string | null;
  readonly role: "member" | "guard" | "leader";
}

export interface GladeChatMessageDto {
  readonly id: string;
  readonly chat_type: "glade";
  readonly chat_id: string;
  readonly author_character_id: string;
  readonly author?: {
    readonly nickname?: string | null;
  } | null;
  readonly message_type: GladeMessageType;
  readonly body: string | null;
  readonly media_id?: string | null;
  readonly media_type?: "image" | null;
  readonly media_url?: string | null;
  readonly media_expires_at?: string | null;
  readonly preview_text: string;
  readonly created_at: string;
  readonly revision: string;
}

export interface GladeChatMessagesResponse {
  readonly messages: readonly GladeChatMessageDto[];
  readonly next_cursor?: string | null;
}

export interface CreateGladeChatRequest {
  readonly operation_id: string;
  readonly first_message_preview: string;
}

export interface SendGladeMessageRequest {
  readonly operation_id: string;
  readonly message_id: string;
  readonly message_type: "text";
  readonly body: string;
}

export interface GladeChatResponse {
  readonly chat: GladeChatDto;
  readonly idempotency: {
    readonly operation_id: string;
    readonly replayed: boolean;
  };
}

export interface GladeMessageResponse {
  readonly chat_id: string;
  readonly message: {
    readonly message_id: string;
    readonly author_character_id: string;
    readonly message_type: "text";
    readonly body: string;
    readonly created_at: string;
  };
  readonly chat_state: GladeChatLifecycleState;
  readonly idempotency: {
    readonly operation_id: string;
    readonly replayed: boolean;
  };
}

export interface PinGladeChatRequest {
  readonly operation_id: string;
  readonly message_id: string;
  readonly title: string;
}

export interface RespondGladeClosePromptRequest {
  readonly operation_id: string;
  readonly keep_open: boolean;
}

export interface GladeChatClient {
  readonly fetchVisibleGladeChats: () => Promise<VisibleGladeChatsResponse>;
  readonly fetchGladeChatDetails: (chatId: string) => Promise<GladeChatDetailsResponse>;
  readonly fetchGladeMessages: (chatId: string, cursor?: string | null) => Promise<GladeChatMessagesResponse>;
  readonly createGladeChat: (request: CreateGladeChatRequest) => Promise<GladeChatResponse>;
  readonly sendGladeMessage: (chatId: string, request: SendGladeMessageRequest) => Promise<GladeMessageResponse>;
  readonly pinGladeChat: (chatId: string, request: PinGladeChatRequest) => Promise<GladeChatResponse>;
  readonly respondClosePrompt: (chatId: string, request: RespondGladeClosePromptRequest) => Promise<GladeChatResponse>;
}

export interface GladeChatInput {
  readonly visible: VisibleGladeChatsResponse;
  readonly details: GladeChatDetailsResponse | null;
  readonly messages: GladeChatMessagesResponse;
  readonly selectedChatId?: string | null;
  readonly collapsed?: boolean;
  readonly composerDraft?: string;
  readonly sendFeedback?: GladeSendFeedback | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface GladeChatState {
  readonly screen: "glade-chat";
  readonly visibleChats: readonly GladeListItemViewModel[];
  readonly selected: GladeDetailViewModel | null;
  readonly messages: readonly GladeMessageViewModel[];
  readonly marker: GladeMarkerViewModel | null;
  readonly composer: GladeComposerViewModel;
  readonly sendFeedback: GladeSendFeedback;
  readonly collapsed: boolean;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface GladeListItemViewModel {
  readonly chatId: string;
  readonly title: string;
  readonly state: GladeChatLifecycleState;
  readonly participantCount: number;
  readonly preview: string;
  readonly activated: boolean;
}

export interface GladeDetailViewModel {
  readonly chatId: string;
  readonly title: string;
  readonly state: GladeChatLifecycleState;
  readonly participantCount: number;
  readonly viewerRole: string;
  readonly activationText: string;
  readonly closePromptText: string | null;
  readonly pinLimitText: string;
  readonly mediaTtlText: string;
}

export interface GladeMessageViewModel {
  readonly id: string;
  readonly authorLabel: string;
  readonly body: string;
  readonly createdAt: string;
  readonly mine: boolean;
  readonly mediaBadge: string | null;
}

export interface GladeMarkerViewModel {
  readonly markerId: string;
  readonly label: string;
  readonly screenXPercent: number;
  readonly screenYPercent: number;
  readonly reopenText: string;
}

export interface GladeComposerViewModel {
  readonly visible: boolean;
  readonly disabled: boolean;
  readonly draft: string;
  readonly remaining: number;
  readonly maxLength: typeof gladeChatMessageMaxLength;
  readonly placeholder: string;
  readonly contract: {
    readonly createEndpoint: "/api/v1/glade-chats";
    readonly sendEndpoint: "/api/v1/glade-chats/{chat_id}/messages";
    readonly requiresOperationId: true;
    readonly requestFields: readonly ["operation_id", "message_id", "message_type", "body"];
  };
}

export interface GladeSendFeedback {
  readonly kind: GladeSendFeedbackKind;
  readonly text: string;
  readonly animation: "none" | "send-denied-shake";
  readonly code: string | null;
}

export interface SendGladeChatMessageCommand {
  readonly client: GladeChatClient;
  readonly chatId?: string | null;
  readonly operationId: string;
  readonly messageId: string;
  readonly body: string;
}

export type SendGladeChatMessageResult =
  | {
      readonly ok: true;
      readonly chatId: string;
      readonly response: GladeMessageResponse;
      readonly feedback: GladeSendFeedback;
    }
  | {
      readonly ok: false;
      readonly feedback: GladeSendFeedback;
    };

export const gladeDeniedCopy = {
  empty: "Напишите первое сообщение, чтобы войти в поляну.",
  tooLong: "Сообщение длиннее 4096 символов. Сократите текст перед отправкой.",
  notVisible: "Эта поляна сейчас не видна с вашей проверенной позиции.",
  writeForbidden: "Писать можно только в доступной поляне или после первого входа.",
  pinLimit: "Лимит закреплений: 5 на игрока. Снимите старое закрепление.",
  unavailable: "Поляна временно недоступна. Попробуйте позже."
} as const;

export async function loadGladeChatState(
  client: GladeChatClient,
  input: Omit<GladeChatInput, "visible" | "details" | "messages">
): Promise<GladeChatState> {
  const visible = await client.fetchVisibleGladeChats();
  const selectedChatId = input.selectedChatId ?? visible.chats[0]?.chat_id ?? null;
  const details = selectedChatId ? await client.fetchGladeChatDetails(selectedChatId) : null;
  const messages = selectedChatId ? await client.fetchGladeMessages(selectedChatId) : { messages: [] };
  return createGladeChatState({ ...input, selectedChatId, visible, details, messages });
}

export function createGladeChatState(input: GladeChatInput): GladeChatState {
  const selectedChat = input.details?.chat ?? input.visible.chats.find((chat) => chat.chat_id === input.selectedChatId) ?? null;
  const marker = selectedChat?.marker ? toMarkerViewModel(selectedChat.marker) : null;
  const diagnostics = input.messages.messages.some((message) => message.chat_type !== "glade")
    ? ["glade-chat-message-contract-mismatch"]
    : [];
  const draft = input.composerDraft ?? "";
  const trimmedDraft = draft.slice(0, gladeChatMessageMaxLength);
  const collapsed = Boolean(input.collapsed && marker);

  return {
    screen: "glade-chat",
    visibleChats: input.visible.chats.map(toListItemViewModel),
    selected: selectedChat ? toDetailViewModel(selectedChat) : null,
    messages: input.messages.messages.map(toMessageViewModel),
    marker,
    composer: {
      visible: true,
      disabled: selectedChat?.state === "ended",
      draft: trimmedDraft,
      remaining: gladeChatMessageMaxLength - trimmedDraft.length,
      maxLength: gladeChatMessageMaxLength,
      placeholder: selectedChat ? "Написать в поляну" : "Первое сообщение создаст поляну рядом",
      contract: {
        createEndpoint: "/api/v1/glade-chats",
        sendEndpoint: "/api/v1/glade-chats/{chat_id}/messages",
        requiresOperationId: true,
        requestFields: ["operation_id", "message_id", "message_type", "body"]
      }
    },
    sendFeedback: input.sendFeedback ?? idleFeedback,
    collapsed,
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    },
    diagnostics
  };
}

export async function sendGladeChatMessage(command: SendGladeChatMessageCommand): Promise<SendGladeChatMessageResult> {
  const body = command.body.trim();
  if (!body) {
    return { ok: false, feedback: deniedFeedback("GLADE_MESSAGE_EMPTY", gladeDeniedCopy.empty) };
  }
  if (body.length > gladeChatMessageMaxLength) {
    return { ok: false, feedback: deniedFeedback("GLADE_MESSAGE_TOO_LONG", gladeDeniedCopy.tooLong) };
  }

  try {
    const chatId = command.chatId ?? (await command.client.createGladeChat({
      operation_id: command.operationId,
      first_message_preview: body.slice(0, 120)
    })).chat.chat_id;
    const response = await command.client.sendGladeMessage(chatId, {
      operation_id: command.operationId,
      message_id: command.messageId,
      message_type: "text",
      body
    });
    return {
      ok: true,
      chatId,
      response,
      feedback: {
        kind: "sent",
        text: response.chat_state === "active" ? "Поляна активна: второй участник ответил." : "Сообщение видно рядом. Ответ активирует маркер беседы.",
        animation: "none",
        code: null
      }
    };
  } catch (error) {
    const code = error instanceof GladeChatClientError ? error.code : "GLADE_WRITE_FORBIDDEN";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function pinGladeMessage(command: {
  readonly client: GladeChatClient;
  readonly chatId: string;
  readonly operationId: string;
  readonly messageId: string;
  readonly title: string;
  readonly existingPinnedCountForViewer: number;
}): Promise<GladeSendFeedback> {
  if (command.existingPinnedCountForViewer >= gladePinLimitPerPlayer) {
    return deniedFeedback("GLADE_PIN_LIMIT_REACHED", gladeDeniedCopy.pinLimit);
  }
  try {
    await command.client.pinGladeChat(command.chatId, {
      operation_id: command.operationId,
      message_id: command.messageId,
      title: command.title
    });
    return { kind: "sent", text: "Сообщение закреплено в поляне.", animation: "none", code: null };
  } catch (error) {
    const code = error instanceof GladeChatClientError ? error.code : "GLADE_PIN_LIMIT_REACHED";
    return deniedFeedback(code, deniedTextForErrorCode(code));
  }
}

export async function respondGladeClosePrompt(command: {
  readonly client: GladeChatClient;
  readonly chatId: string;
  readonly operationId: string;
  readonly keepOpen: boolean;
}): Promise<GladeSendFeedback> {
  try {
    await command.client.respondClosePrompt(command.chatId, {
      operation_id: command.operationId,
      keep_open: command.keepOpen
    });
    return {
      kind: "sent",
      text: command.keepOpen ? "Поляна остаётся открытой." : "Поляна закроется после подтверждения.",
      animation: "none",
      code: null
    };
  } catch (error) {
    const code = error instanceof GladeChatClientError ? error.code : "GLADE_WRITE_FORBIDDEN";
    return deniedFeedback(code, deniedTextForErrorCode(code));
  }
}

export function renderGladeChatHtml(state: GladeChatState): string {
  const visibleItems = state.visibleChats.length > 0
    ? state.visibleChats.map((chat) => `<button class="synaps-glade__list-item${chat.activated ? " synaps-glade__list-item--active" : ""}" data-chat-id="${escapeHtml(chat.chatId)}"><strong>${escapeHtml(chat.title)}</strong><span>${chat.participantCount} участников</span><p>${escapeHtml(chat.preview)}</p></button>`).join("")
    : `<section class="synaps-glade__empty" data-testid="glade-empty">Рядом пока нет открытых полян.</section>`;
  const messages = state.messages.length > 0
    ? state.messages.map((message) => `<article class="synaps-glade__message${message.mine ? " synaps-glade__message--mine" : ""}" data-message-id="${escapeHtml(message.id)}"><span>${escapeHtml(message.authorLabel)}</span><p>${escapeHtml(message.body)}</p>${message.mediaBadge ? `<small>${escapeHtml(message.mediaBadge)}</small>` : ""}<time>${escapeHtml(message.createdAt)}</time></article>`).join("")
    : `<section class="synaps-glade__first" data-testid="glade-first-message">Первое сообщение присоединит вас к поляне. Ответ второго участника активирует маркер беседы.</section>`;
  const selected = state.selected
    ? `<header class="synaps-glade__header"><span>Поляна</span><strong>${escapeHtml(state.selected.title)}</strong><p>${escapeHtml(state.selected.activationText)}</p></header><section class="synaps-glade__meta" data-testid="glade-detail"><span>${escapeHtml(state.selected.viewerRole)}</span><span>${state.selected.participantCount} рядом</span><span>${escapeHtml(state.selected.mediaTtlText)}</span></section>${state.selected.closePromptText ? `<aside class="synaps-glade__close-prompt" data-testid="glade-close-prompt">${escapeHtml(state.selected.closePromptText)}</aside>` : ""}`
    : `<header class="synaps-glade__header"><span>Поляна</span><strong>Локальный чат</strong><p>Начните с первого сообщения, backend проверит доступность поляны.</p></header>`;
  const marker = state.marker
    ? `<button class="synaps-glade-marker" data-testid="glade-marker" data-marker-id="${escapeHtml(state.marker.markerId)}" style="left:${state.marker.screenXPercent}%;top:${state.marker.screenYPercent}%"><span>${escapeHtml(state.marker.label)}</span><small>${escapeHtml(state.marker.reopenText)}</small></button>`
    : "";
  const diagnostics = state.diagnostics.length > 0
    ? `<aside class="synaps-glade__diagnostic" data-testid="glade-diagnostic">Glade message contract needs review</aside>`
    : "";
  const feedback = state.sendFeedback.kind === "idle"
    ? ""
    : `<p class="synaps-glade__feedback" data-testid="glade-send-feedback" data-animation="${state.sendFeedback.animation}" data-code="${escapeHtml(state.sendFeedback.code ?? "")}">${escapeHtml(state.sendFeedback.text)}</p>`;
  const collapsedClass = state.collapsed ? " synaps-glade--collapsed" : "";
  const disabled = state.composer.disabled ? " disabled aria-disabled=\"true\"" : "";

  return `<main class="synaps-glade synaps-glade--${state.viewport.mobile ? "mobile" : "wide"}${collapsedClass}" data-screen="${state.screen}" data-collapsed="${state.collapsed}"><section class="synaps-glade__map-layer" aria-hidden="true">${marker}</section><section class="synaps-glade__list" data-testid="glade-list">${visibleItems}</section><section class="synaps-glade__sheet" data-testid="glade-sheet">${selected}<section class="synaps-glade__messages" aria-label="История поляны">${messages}</section>${diagnostics}<footer class="synaps-glade__composer" data-testid="glade-composer"><textarea maxlength="${state.composer.maxLength}" placeholder="${escapeHtml(state.composer.placeholder)}"${disabled}>${escapeHtml(state.composer.draft)}</textarea><button data-testid="glade-send"${disabled}>Отправить</button><span class="synaps-glade__remaining">${state.composer.remaining}</span>${feedback}</footer><button class="synaps-glade__collapse" data-testid="glade-collapse">Свернуть</button></section></main>`;
}

export const gladeChatCss = `
.synaps-glade{min-height:100svh;background:#07100e;color:#f3f7f1;font:500 15px/1.38 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;position:relative;overflow:hidden;padding:calc(env(safe-area-inset-top,0px) + 12px) 12px calc(env(safe-area-inset-bottom,0px) + 12px);box-sizing:border-box}
.synaps-glade__map-layer{position:absolute;inset:0;background:radial-gradient(circle at 58% 36%,#20372f 0,#10211c 44%,#07100e 100%)}
.synaps-glade__list{position:relative;z-index:2;display:flex;gap:8px;overflow:auto;padding-bottom:8px;scrollbar-width:none}.synaps-glade__list::-webkit-scrollbar{display:none}
.synaps-glade__list-item{min-width:190px;max-width:230px;text-align:left;border:1px solid rgba(243,247,241,.14);border-radius:18px;background:rgba(7,16,14,.78);color:#f3f7f1;padding:10px}.synaps-glade__list-item strong{display:block}.synaps-glade__list-item span{display:inline-flex;margin-top:4px;color:#9fb0a9;font-size:12px}.synaps-glade__list-item p{margin:6px 0 0;color:#d5e0db;font-size:13px}.synaps-glade__list-item--active{border-color:rgba(149,211,174,.48)}
.synaps-glade__sheet{position:fixed;z-index:3;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);max-height:min(72svh,620px);display:grid;grid-template-rows:auto auto minmax(100px,1fr) auto auto;gap:10px;border:1px solid rgba(243,247,241,.14);border-radius:24px;background:rgba(8,17,15,.9);box-shadow:0 18px 52px rgba(0,0,0,.32);padding:14px;box-sizing:border-box}
.synaps-glade__header{display:grid;gap:3px}.synaps-glade__header span{color:#95d3ae;font-size:12px}.synaps-glade__header strong{font-size:24px;letter-spacing:-.035em}.synaps-glade__header p{margin:0;color:#b8c6c0;font-size:13px}
.synaps-glade__meta{display:flex;gap:8px;overflow:auto}.synaps-glade__meta span{white-space:nowrap;border-radius:999px;background:rgba(243,247,241,.075);padding:6px 9px;color:#cbd7d2;font-size:12px}.synaps-glade__close-prompt{border-left:2px solid #ffd98a;padding-left:9px;color:#ffd98a;font-size:13px}.synaps-glade__messages{display:flex;flex-direction:column;gap:9px;overflow:auto;min-height:0;scrollbar-width:none}.synaps-glade__messages::-webkit-scrollbar{display:none}
.synaps-glade__message{max-width:86%;display:grid;gap:3px}.synaps-glade__message span{color:#91a29b;font-size:12px}.synaps-glade__message p{margin:0;border-radius:18px 18px 18px 6px;background:rgba(243,247,241,.075);padding:10px 12px}.synaps-glade__message small{color:#ffd98a;font-size:12px}.synaps-glade__message time{color:#6f7e78;font-size:11px}.synaps-glade__message--mine{align-self:flex-end}.synaps-glade__message--mine p{border-radius:18px 18px 6px 18px;background:#95d3ae;color:#07100e}.synaps-glade__message--mine span,.synaps-glade__message--mine time{text-align:right}
.synaps-glade__first,.synaps-glade__empty{margin:auto;color:#a9bab3;text-align:center;max-width:280px}.synaps-glade__diagnostic{color:#ffd98a;font-size:13px}.synaps-glade__composer{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}.synaps-glade__composer textarea{min-height:48px;max-height:108px;resize:none;border:1px solid rgba(243,247,241,.14);border-radius:16px;background:rgba(243,247,241,.06);color:#f3f7f1;padding:12px;font:inherit}.synaps-glade__composer textarea:disabled{color:#87958f;background:rgba(243,247,241,.035)}.synaps-glade__composer button{min-height:48px;border:0;border-radius:16px;background:#95d3ae;color:#07100e;font:750 15px/1 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:0 14px}.synaps-glade__composer button:disabled{background:#2b3833;color:#7e8d86}.synaps-glade__remaining{grid-column:1/2;color:#84938d;font-size:12px}.synaps-glade__feedback{grid-column:1/-1;margin:0;color:#ffd98a;font-size:13px}.synaps-glade__feedback[data-animation="send-denied-shake"]{animation:synaps-glade-denied .28s ease-out both}.synaps-glade__collapse{justify-self:center;border:0;background:transparent;color:#9fb0a9;padding:4px 10px}.synaps-glade-marker{position:absolute;z-index:4;transform:translate(-50%,-50%);border:1px solid rgba(149,211,174,.55);border-radius:999px;background:rgba(8,17,15,.86);color:#f3f7f1;padding:8px 10px;display:grid;gap:1px;text-align:left}.synaps-glade-marker span{font-weight:750}.synaps-glade-marker small{color:#95d3ae;font-size:11px}.synaps-glade--collapsed .synaps-glade__sheet{display:none}
@keyframes synaps-glade-denied{0%,100%{opacity:1;transform:translateX(0)}25%{transform:translateX(-5px)}55%{transform:translateX(4px)}80%{transform:translateX(-2px)}}
`;

export function createSafeMockGladeChatClient(options: {
  readonly visible?: VisibleGladeChatsResponse;
  readonly details?: GladeChatDetailsResponse;
  readonly messages?: GladeChatMessagesResponse;
  readonly authorCharacterId?: string;
  readonly deniedCode?: string | null;
} = {}): GladeChatClient {
  const visible = options.visible ?? safeMockVisibleGladeChats;
  const details = options.details ?? safeMockGladeDetails;
  const messages = options.messages ?? safeMockGladeMessages;
  return {
    fetchVisibleGladeChats: async () => visible,
    fetchGladeChatDetails: async () => details,
    fetchGladeMessages: async () => messages,
    createGladeChat: async (request) => {
      if (options.deniedCode) {
        throw new GladeChatClientError(options.deniedCode, deniedTextForErrorCode(options.deniedCode));
      }
      return { chat: details.chat, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    sendGladeMessage: async (chatId, request) => {
      if (options.deniedCode) {
        throw new GladeChatClientError(options.deniedCode, deniedTextForErrorCode(options.deniedCode));
      }
      return {
        chat_id: chatId,
        message: {
          message_id: request.message_id,
          author_character_id: options.authorCharacterId ?? "character-me",
          message_type: "text",
          body: request.body,
          created_at: "2026-04-29T00:03:00.000Z"
        },
        chat_state: details.chat.state,
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    },
    pinGladeChat: async (chatId, request) => {
      if (options.deniedCode) {
        throw new GladeChatClientError(options.deniedCode, deniedTextForErrorCode(options.deniedCode));
      }
      return { chat: { ...details.chat, chat_id: chatId, title: request.title }, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    respondClosePrompt: async (_chatId, request) => ({
      chat: { ...details.chat, state: request.keep_open ? "active" : "ended", close_prompt: null },
      idempotency: { operation_id: request.operation_id, replayed: false }
    })
  };
}

export class GladeChatClientError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "GladeChatClientError";
    this.code = code;
  }
}

export const safeMockVisibleGladeChats = {
  chats: [{
    chat_id: "00000000-0000-4000-8000-000000005101",
    title: "У лип",
    state: "active",
    participant_count: 2,
    last_preview: "Я рядом, кто гуляет?",
    marker: {
      marker_id: "glade-marker-5101",
      label: "2 в поляне",
      screen_x_percent: 42,
      screen_y_percent: 58
    },
    revision: "2"
  }, {
    chat_id: "00000000-0000-4000-8000-000000005102",
    title: "Первый привет",
    state: "draft",
    participant_count: 1,
    last_preview: "Кто на площадке?",
    marker: null,
    revision: "1"
  }]
} as const satisfies VisibleGladeChatsResponse;

export const safeMockGladeDetails = {
  chat: {
    chat_id: "00000000-0000-4000-8000-000000005101",
    title: "У лип",
    state: "active",
    participant_count: 2,
    viewer_role: "member",
    pinned_count_for_viewer: 4,
    close_prompt: null,
    marker: {
      marker_id: "glade-marker-5101",
      label: "2 в поляне",
      screen_x_percent: 42,
      screen_y_percent: 58
    },
    revision: "2"
  },
  participants: [{ character_id: "character-me", nickname: "Вы", role: "leader" }, { character_id: "character-near", nickname: "Мира", role: "guard" }]
} as const satisfies GladeChatDetailsResponse;

export const safeMockClosePromptGladeDetails = {
  ...safeMockGladeDetails,
  chat: {
    ...safeMockGladeDetails.chat,
    state: "close_prompt",
    close_prompt: {
      started_at: "2026-04-29T00:05:00.000Z",
      closes_at: "2026-04-29T00:06:00.000Z"
    }
  }
} as const satisfies GladeChatDetailsResponse;

export const safeMockGladeMessages = {
  messages: [{
    id: "00000000-0000-4000-8000-000000005201",
    chat_type: "glade",
    chat_id: "00000000-0000-4000-8000-000000005101",
    author_character_id: "character-near",
    author: { nickname: "Мира" },
    message_type: "text",
    body: "Я рядом, кто гуляет?",
    preview_text: "Я рядом, кто гуляет?",
    created_at: "2026-04-29T00:00:00.000Z",
    revision: "1"
  }, {
    id: "00000000-0000-4000-8000-000000005202",
    chat_type: "glade",
    chat_id: "00000000-0000-4000-8000-000000005101",
    author_character_id: "character-me",
    author: { nickname: "Вы" },
    message_type: "media",
    body: "Фото лавочки",
    media_id: "media-safe-1",
    media_type: "image",
    media_url: "https://cdn.example.invalid/raw-media-should-not-render.jpg",
    media_expires_at: "2026-04-29T00:05:00.000Z",
    preview_text: "Фото лавочки",
    created_at: "2026-04-29T00:01:00.000Z",
    revision: "2"
  }]
} as const satisfies GladeChatMessagesResponse;

const idleFeedback: GladeSendFeedback = {
  kind: "idle",
  text: "",
  animation: "none",
  code: null
};

function toListItemViewModel(chat: VisibleGladeChatDto): GladeListItemViewModel {
  return {
    chatId: chat.chat_id,
    title: chat.title?.trim() || "Поляна рядом",
    state: chat.state,
    participantCount: chat.participant_count,
    preview: chat.last_preview?.trim() || (chat.state === "draft" ? "Первое сообщение ждёт ответа" : "Открытая локальная беседа"),
    activated: chat.state === "active" || chat.state === "close_prompt"
  };
}

function toDetailViewModel(chat: GladeChatDto | VisibleGladeChatDto): GladeDetailViewModel {
  const state = chat.state;
  const pinnedCount = "pinned_count_for_viewer" in chat ? chat.pinned_count_for_viewer ?? 0 : 0;
  return {
    chatId: chat.chat_id,
    title: chat.title?.trim() || "Поляна рядом",
    state,
    participantCount: chat.participant_count,
    viewerRole: "viewer_role" in chat ? roleLabel(chat.viewer_role) : "читатель рядом",
    activationText: state === "draft" ? "Первый ответ второго участника активирует маркер беседы." : "Беседа активна, маркер открывает её с карты.",
    closePromptText: "close_prompt" in chat && chat.close_prompt ? `Нет активности 5 минут. Ответьте до ${chat.close_prompt.closes_at}, иначе поляна закроется.` : null,
    pinLimitText: `Закрепления: ${pinnedCount}/${gladePinLimitPerPlayer}`,
    mediaTtlText: "Медиа видно 5 минут; сырые ссылки не показываются."
  };
}

function toMessageViewModel(message: GladeChatMessageDto): GladeMessageViewModel {
  return {
    id: message.id,
    authorLabel: message.author?.nickname?.trim() || shortCharacterId(message.author_character_id),
    body: message.body?.trim() || message.preview_text,
    createdAt: message.created_at,
    mine: message.author_character_id === "character-me",
    mediaBadge: message.message_type === "media" ? mediaBadgeForMessage(message) : null
  };
}

function toMarkerViewModel(marker: GladeChatMarkerDto): GladeMarkerViewModel {
  return {
    markerId: marker.marker_id,
    label: marker.label,
    screenXPercent: clampPercent(marker.screen_x_percent ?? 50),
    screenYPercent: clampPercent(marker.screen_y_percent ?? 56),
    reopenText: "Открыть"
  };
}

function mediaBadgeForMessage(message: GladeChatMessageDto): string {
  const expiresAt = message.media_expires_at ? ` до ${message.media_expires_at}` : " 5 минут";
  return `Медиа ${message.media_type ?? "image"}: доступно${expiresAt}`;
}

function deniedTextForErrorCode(code: string): string {
  if (code === "GLADE_MESSAGE_TOO_LONG") {
    return gladeDeniedCopy.tooLong;
  }
  if (code === "GLADE_NOT_VISIBLE") {
    return gladeDeniedCopy.notVisible;
  }
  if (code === "GLADE_PIN_LIMIT_REACHED") {
    return gladeDeniedCopy.pinLimit;
  }
  if (code === "GLADE_WRITE_FORBIDDEN") {
    return gladeDeniedCopy.writeForbidden;
  }
  return gladeDeniedCopy.unavailable;
}

function deniedFeedback(code: string, text: string): GladeSendFeedback {
  return { kind: "denied", text, animation: "send-denied-shake", code };
}

function roleLabel(role: GladeChatDto["viewer_role"]): string {
  if (role === "leader") {
    return "лидер";
  }
  if (role === "guard") {
    return "страж";
  }
  if (role === "retained") {
    return "сохранённый доступ";
  }
  if (role === "member") {
    return "участник";
  }
  return "читатель рядом";
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 50;
  }
  return Math.min(92, Math.max(8, Math.round(value)));
}

function shortCharacterId(characterId: string): string {
  return `Участник ${characterId.slice(0, 8)}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

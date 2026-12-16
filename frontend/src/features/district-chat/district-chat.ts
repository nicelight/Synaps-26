export const districtChatMessageMaxLength = 4096;

export type DistrictChatWriteState = "allowed" | "stale" | "outside" | "accuracy-low" | "denied" | "unavailable";
export type DistrictSendFeedbackKind = "idle" | "sent" | "denied";

export interface CurrentDistrictDto {
  readonly district_id: string;
  readonly chat_id: string;
  readonly name: string;
}

export interface DistrictWriteAccessDto {
  readonly state: DistrictChatWriteState;
  readonly reason_code?: string | null;
  readonly freshness_seconds?: number | null;
  readonly accuracy_meters?: number | null;
}

export interface CurrentDistrictResponse {
  readonly district: CurrentDistrictDto | null;
  readonly write_access: DistrictWriteAccessDto;
}

export interface DistrictChatMessageDto {
  readonly id: string;
  readonly chat_type: "district";
  readonly chat_id: string;
  readonly author_character_id: string;
  readonly author?: {
    readonly nickname?: string | null;
  } | null;
  readonly message_type: "text" | "media";
  readonly body: string | null;
  readonly media_url?: string | null;
  readonly media_expires_at?: string | null;
  readonly preview_text: string;
  readonly created_at: string;
  readonly revision: string;
}

export interface DistrictChatMessagesResponse {
  readonly messages: readonly DistrictChatMessageDto[];
  readonly next_cursor?: string | null;
}

export interface SendDistrictMessageRequest {
  readonly operation_id: string;
  readonly message_id: string;
  readonly message_type: "text";
  readonly body: string;
}

export interface DistrictMessageResponse {
  readonly id: string;
  readonly chat_type: "district";
  readonly chat_id: string;
  readonly author_character_id: string;
  readonly author?: {
    readonly nickname?: string | null;
  } | null;
  readonly message_type: "text";
  readonly body: string;
  readonly media_url: string | null;
  readonly media_expires_at: string | null;
  readonly preview_text: string;
  readonly created_at: string;
  readonly revision: string;
  readonly idempotency: {
    readonly operation_id: string;
    readonly replayed: boolean;
  };
}

export interface DistrictChatClient {
  readonly fetchCurrentDistrict: () => Promise<CurrentDistrictResponse>;
  readonly fetchDistrictMessages: (districtId: string, cursor?: string | null) => Promise<DistrictChatMessagesResponse>;
  readonly sendDistrictMessage: (districtId: string, request: SendDistrictMessageRequest) => Promise<DistrictMessageResponse>;
}

export interface DistrictChatInput {
  readonly current: CurrentDistrictResponse;
  readonly messages: DistrictChatMessagesResponse;
  readonly composerDraft?: string;
  readonly sendFeedback?: DistrictSendFeedback | null;
  readonly localChatModeLabel?: string | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface DistrictChatState {
  readonly screen: "district-chat";
  readonly district: DistrictHeaderViewModel;
  readonly messages: readonly DistrictMessageViewModel[];
  readonly composer: DistrictComposerViewModel;
  readonly sendFeedback: DistrictSendFeedback;
  readonly localChatMode: {
    readonly visible: boolean;
    readonly label: string;
  };
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface DistrictHeaderViewModel {
  readonly districtId: string | null;
  readonly chatId: string | null;
  readonly title: string;
  readonly writeState: DistrictChatWriteState;
  readonly statusText: string;
}

export interface DistrictMessageViewModel {
  readonly id: string;
  readonly authorLabel: string;
  readonly body: string;
  readonly createdAt: string;
  readonly mine: boolean;
}

export interface DistrictComposerViewModel {
  readonly visible: boolean;
  readonly disabled: boolean;
  readonly draft: string;
  readonly maxLength: typeof districtChatMessageMaxLength;
  readonly placeholder: string;
  readonly contract: {
    readonly endpoint: "/api/v1/districts/{district_id}/chat/messages";
    readonly requiresOperationId: true;
    readonly requestFields: readonly ["operation_id", "message_id", "message_type", "body"];
  };
}

export interface DistrictSendFeedback {
  readonly kind: DistrictSendFeedbackKind;
  readonly text: string;
  readonly animation: "none" | "send-denied-shake";
  readonly code: string | null;
}

export interface SendDistrictChatMessageCommand {
  readonly client: DistrictChatClient;
  readonly districtId: string;
  readonly operationId: string;
  readonly messageId: string;
  readonly body: string;
}

export type SendDistrictChatMessageResult =
  | {
      readonly ok: true;
      readonly response: DistrictMessageResponse;
      readonly feedback: DistrictSendFeedback;
    }
  | {
      readonly ok: false;
      readonly feedback: DistrictSendFeedback;
    };

export const districtDeniedCopy = {
  stale: "Обновите геопозицию: районка пишет только по свежей проверке.",
  outside: "Вы вне этого района. Читать можно, писать сюда нельзя.",
  accuracyLow: "Слишком неточная геопозиция у границы района.",
  denied: "Разрешите геопозицию, чтобы писать в районку.",
  unavailable: "Районка пока доступна только для чтения."
} as const;

export function createDistrictChatState(input: DistrictChatInput): DistrictChatState {
  const writeState = input.current.write_access.state;
  const district = input.current.district;
  const diagnostics = input.messages.messages.some((message) => message.chat_type !== "district")
    ? ["district-chat-message-contract-mismatch"]
    : [];

  return {
    screen: "district-chat",
    district: {
      districtId: district?.district_id ?? null,
      chatId: district?.chat_id ?? null,
      title: district?.name ?? "Районка",
      writeState,
      statusText: statusTextForWriteState(writeState)
    },
    messages: input.messages.messages.map(toMessageViewModel),
    composer: {
      visible: true,
      disabled: writeState !== "allowed" || !district,
      draft: (input.composerDraft ?? "").slice(0, districtChatMessageMaxLength),
      maxLength: districtChatMessageMaxLength,
      placeholder: writeState === "allowed" ? "Написать в районку" : deniedTextForWriteState(writeState),
      contract: {
        endpoint: "/api/v1/districts/{district_id}/chat/messages",
        requiresOperationId: true,
        requestFields: ["operation_id", "message_id", "message_type", "body"]
      }
    },
    sendFeedback: input.sendFeedback ?? idleFeedback,
    localChatMode: {
      visible: input.localChatModeLabel !== null,
      label: input.localChatModeLabel ?? "Локальный чат можно держать рядом"
    },
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    },
    diagnostics
  };
}

export async function loadDistrictChatState(
  client: DistrictChatClient,
  input: Omit<DistrictChatInput, "current" | "messages">
): Promise<DistrictChatState> {
  const current = await client.fetchCurrentDistrict();
  const messages = current.district
    ? await client.fetchDistrictMessages(current.district.district_id)
    : { messages: [] };
  return createDistrictChatState({ ...input, current, messages });
}

export async function sendDistrictChatMessage(command: SendDistrictChatMessageCommand): Promise<SendDistrictChatMessageResult> {
  const body = command.body.trim();
  if (!body) {
    return {
      ok: false,
      feedback: deniedFeedback("DISTRICT_MESSAGE_BODY_REQUIRED", "Напишите сообщение перед отправкой.")
    };
  }

  try {
    const response = await command.client.sendDistrictMessage(command.districtId, {
      operation_id: command.operationId,
      message_id: command.messageId,
      message_type: "text",
      body
    });
    return {
      ok: true,
      response,
      feedback: {
        kind: "sent",
        text: "Отправлено в районку.",
        animation: "none",
        code: null
      }
    };
  } catch (error) {
    const code = error instanceof DistrictChatClientError ? error.code : "DISTRICT_WRITE_FORBIDDEN";
    return {
      ok: false,
      feedback: deniedFeedback(code, deniedTextForErrorCode(code))
    };
  }
}

export function renderDistrictChatHtml(state: DistrictChatState): string {
  const messages = state.messages.length > 0
    ? state.messages.map((message) => `<article class="synaps-district-chat__message${message.mine ? " synaps-district-chat__message--mine" : ""}" data-message-id="${escapeHtml(message.id)}"><span>${escapeHtml(message.authorLabel)}</span><p>${escapeHtml(message.body)}</p><time>${escapeHtml(message.createdAt)}</time></article>`).join("")
    : `<section class="synaps-district-chat__empty" data-testid="district-chat-empty">История районки появится здесь.</section>`;
  const diagnostics = state.diagnostics.length > 0
    ? `<aside class="synaps-district-chat__diagnostic" data-testid="district-chat-diagnostic">District message contract needs review</aside>`
    : "";
  const feedback = state.sendFeedback.kind === "idle"
    ? ""
    : `<p class="synaps-district-chat__feedback" data-testid="district-send-feedback" data-animation="${state.sendFeedback.animation}" data-code="${escapeHtml(state.sendFeedback.code ?? "")}">${escapeHtml(state.sendFeedback.text)}</p>`;
  const disabled = state.composer.disabled ? " disabled aria-disabled=\"true\"" : "";

  return `<main class="synaps-district-chat synaps-district-chat--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}" data-write-state="${state.district.writeState}"><header class="synaps-district-chat__header"><span>Районка</span><strong>${escapeHtml(state.district.title)}</strong><p>${escapeHtml(state.district.statusText)}</p></header><section class="synaps-district-chat__local-mode" data-testid="district-local-mode">${escapeHtml(state.localChatMode.label)}</section><section class="synaps-district-chat__messages" aria-label="История районки">${messages}</section>${diagnostics}<footer class="synaps-district-chat__composer" data-testid="district-composer"><textarea maxlength="${state.composer.maxLength}" placeholder="${escapeHtml(state.composer.placeholder)}"${disabled}>${escapeHtml(state.composer.draft)}</textarea>${feedback}<button data-testid="district-send"${disabled}>Отправить</button></footer></main>`;
}

export const districtChatCss = `
.synaps-district-chat{min-height:100svh;background:#09110f;color:#f4f7f2;font:500 15px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 128px);box-sizing:border-box;display:grid;grid-template-rows:auto auto 1fr;gap:12px}
.synaps-district-chat__header{display:grid;gap:3px}.synaps-district-chat__header span{color:#93a49d;font-size:13px}.synaps-district-chat__header strong{font-size:27px;letter-spacing:-.035em}.synaps-district-chat__header p{margin:0;color:#b7c4bf;font-size:13px}
.synaps-district-chat__local-mode{color:#95d3ae;font-size:13px;border-left:2px solid #95d3ae;padding-left:9px}.synaps-district-chat__messages{display:flex;flex-direction:column;gap:10px;overflow:auto;min-height:0;padding:2px 0 6px;scrollbar-width:none}.synaps-district-chat__messages::-webkit-scrollbar{display:none}
.synaps-district-chat__message{max-width:86%;display:grid;gap:3px}.synaps-district-chat__message span{color:#93a49d;font-size:12px}.synaps-district-chat__message p{margin:0;border-radius:18px 18px 18px 6px;background:rgba(244,247,242,.075);padding:10px 12px}.synaps-district-chat__message time{color:#718079;font-size:11px}.synaps-district-chat__message--mine{align-self:flex-end}.synaps-district-chat__message--mine p{border-radius:18px 18px 6px 18px;background:#9bd8b5;color:#07100d}.synaps-district-chat__message--mine span,.synaps-district-chat__message--mine time{text-align:right}
.synaps-district-chat__empty{margin:auto;color:#93a49d;text-align:center}.synaps-district-chat__diagnostic{color:#ffd98a;font-size:13px}.synaps-district-chat__composer{position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(to top,#09110f 82%,rgba(9,17,15,0));box-sizing:border-box;display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}.synaps-district-chat__composer textarea{min-height:48px;max-height:112px;resize:none;border:1px solid rgba(244,247,242,.14);border-radius:16px;background:rgba(244,247,242,.06);color:#f4f7f2;padding:12px;font:inherit}.synaps-district-chat__composer textarea:disabled{color:#8a9892;background:rgba(244,247,242,.035)}.synaps-district-chat__composer button{min-height:48px;border:0;border-radius:16px;background:#9bd8b5;color:#07100d;font:750 15px/1 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:0 14px}.synaps-district-chat__composer button:disabled{background:#2b3833;color:#7e8d86}.synaps-district-chat__feedback{grid-column:1/-1;margin:0;color:#ffd98a;font-size:13px}.synaps-district-chat__feedback[data-animation="send-denied-shake"]{animation:synaps-send-denied .28s ease-out both}
@keyframes synaps-send-denied{0%,100%{opacity:1;transform:translateX(0)}25%{transform:translateX(-5px)}55%{transform:translateX(4px)}80%{transform:translateX(-2px)}}
`;

export function createSafeMockDistrictChatClient(options: {
  readonly current?: CurrentDistrictResponse;
  readonly messages?: DistrictChatMessagesResponse;
  readonly authorCharacterId?: string;
  readonly deniedCode?: string | null;
} = {}): DistrictChatClient {
  const current = options.current ?? safeMockCurrentDistrict;
  const messages = options.messages ?? safeMockDistrictMessages;
  return {
    fetchCurrentDistrict: async () => current,
    fetchDistrictMessages: async () => messages,
    sendDistrictMessage: async (districtId, request) => {
      const code = options.deniedCode ?? writeStateToErrorCode(current.write_access.state);
      if (!current.district || districtId !== current.district.district_id) {
        throw new DistrictChatClientError("DISTRICT_NOT_FOUND", "District chat is not available.");
      }
      if (code) {
        throw new DistrictChatClientError(code, deniedTextForErrorCode(code));
      }
      return {
        id: request.message_id,
        chat_type: "district",
        chat_id: current.district.chat_id,
        author_character_id: options.authorCharacterId ?? "character-me",
        author: null,
        message_type: "text",
        body: request.body,
        media_url: null,
        media_expires_at: null,
        preview_text: request.body,
        created_at: "2026-04-29T00:00:00.000Z",
        revision: "3",
        idempotency: {
          operation_id: request.operation_id,
          replayed: false
        }
      };
    }
  };
}

export class DistrictChatClientError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DistrictChatClientError";
    this.code = code;
  }
}

export const safeMockCurrentDistrict = {
  district: {
    district_id: "00000000-0000-4000-8000-000000007001",
    chat_id: "00000000-0000-4000-8000-000000007101",
    name: "Северный квартал"
  },
  write_access: {
    state: "allowed"
  }
} as const satisfies CurrentDistrictResponse;

export const safeMockDistrictMessages = {
  messages: [{
    id: "00000000-0000-4000-8000-000000007201",
    chat_type: "district",
    chat_id: "00000000-0000-4000-8000-000000007101",
    author_character_id: "character-neighbor",
    author: { nickname: "Мира" },
    message_type: "text",
    body: "Кто видел двор после дождя?",
    preview_text: "Кто видел двор после дождя?",
    created_at: "2026-04-29T00:00:00.000Z",
    revision: "1"
  }, {
    id: "00000000-0000-4000-8000-000000007202",
    chat_type: "district",
    chat_id: "00000000-0000-4000-8000-000000007101",
    author_character_id: "character-me",
    author: { nickname: "Вы" },
    message_type: "text",
    body: "Я рядом, могу посмотреть.",
    preview_text: "Я рядом, могу посмотреть.",
    created_at: "2026-04-29T00:01:00.000Z",
    revision: "2"
  }]
} as const satisfies DistrictChatMessagesResponse;

const idleFeedback: DistrictSendFeedback = {
  kind: "idle",
  text: "",
  animation: "none",
  code: null
};

function toMessageViewModel(message: DistrictChatMessageDto): DistrictMessageViewModel {
  return {
    id: message.id,
    authorLabel: message.author?.nickname?.trim() || shortCharacterId(message.author_character_id),
    body: message.body?.trim() || message.preview_text,
    createdAt: message.created_at,
    mine: message.author_character_id === "character-me"
  };
}

function statusTextForWriteState(state: DistrictChatWriteState): string {
  if (state === "allowed") {
    return "Писать можно: verified-положение внутри района.";
  }
  return deniedTextForWriteState(state);
}

function deniedTextForWriteState(state: DistrictChatWriteState): string {
  if (state === "stale") {
    return districtDeniedCopy.stale;
  }
  if (state === "outside") {
    return districtDeniedCopy.outside;
  }
  if (state === "accuracy-low") {
    return districtDeniedCopy.accuracyLow;
  }
  if (state === "denied") {
    return districtDeniedCopy.denied;
  }
  return districtDeniedCopy.unavailable;
}

function deniedTextForErrorCode(code: string): string {
  if (code === "LOCATION_STALE") {
    return districtDeniedCopy.stale;
  }
  if (code === "LOCATION_NOT_IN_DISTRICT") {
    return districtDeniedCopy.outside;
  }
  if (code === "LOCATION_ACCURACY_LOW") {
    return districtDeniedCopy.accuracyLow;
  }
  if (code === "LOCATION_DENIED" || code === "DISTRICT_WRITE_FORBIDDEN") {
    return districtDeniedCopy.denied;
  }
  return districtDeniedCopy.unavailable;
}

function writeStateToErrorCode(state: DistrictChatWriteState): string | null {
  if (state === "allowed") {
    return null;
  }
  if (state === "stale") {
    return "LOCATION_STALE";
  }
  if (state === "outside") {
    return "LOCATION_NOT_IN_DISTRICT";
  }
  if (state === "accuracy-low") {
    return "LOCATION_ACCURACY_LOW";
  }
  return "DISTRICT_WRITE_FORBIDDEN";
}

function deniedFeedback(code: string, text: string): DistrictSendFeedback {
  return {
    kind: "denied",
    text,
    animation: "send-denied-shake",
    code
  };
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

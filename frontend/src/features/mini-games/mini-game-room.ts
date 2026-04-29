export type MiniGameRoomState = "waiting" | "started" | "cancelled" | "expired";
export type MiniGameSessionState = "active" | "completed" | "cancelled";
export type MiniGameParticipantState = "joined" | "left";
export type MiniGameTrustWarning = "none" | "restricted" | "review_required";
export type MiniGameRoomActionKind = "create" | "join" | "start" | "leave" | "cancel";

export interface MiniGameDefinitionDto {
  readonly definition_id: string;
  readonly key: string;
  readonly name: string;
  readonly min_participants: number;
  readonly max_participants: number;
  readonly requires_social_spot: boolean;
}

export interface MiniGameParticipantDto {
  readonly participant_id: string;
  readonly character_id: string;
  readonly nickname?: string | null;
  readonly state: MiniGameParticipantState;
  readonly trust_warning_category: MiniGameTrustWarning;
}

export interface MiniGameRoomDto {
  readonly room_id: string;
  readonly definition_id: string;
  readonly definition_name: string;
  readonly host_character_id: string;
  readonly state: MiniGameRoomState;
  readonly capacity: number;
  readonly participant_count: number;
  readonly participants: readonly MiniGameParticipantDto[];
}

export interface MiniGameRoomResponse {
  readonly room: MiniGameRoomDto;
  readonly revision: string;
}

export interface MiniGameSessionDto {
  readonly session_id: string;
  readonly room_id: string;
  readonly definition_id: string;
  readonly state: MiniGameSessionState;
  readonly started_at: string;
  readonly ended_at?: string | null;
}

export interface MiniGameSessionResponse {
  readonly session: MiniGameSessionDto;
  readonly revision: string;
}

export interface MiniGameDefinitionsResponse {
  readonly definitions: readonly MiniGameDefinitionDto[];
}

export interface CreateMiniGameRoomRequest {
  readonly operation_id: string;
  readonly definition_id: string;
  readonly room_id: string;
  readonly participant_id: string;
  readonly capacity?: number;
}

export interface JoinMiniGameRoomRequest {
  readonly operation_id: string;
  readonly participant_id: string;
}

export interface StartMiniGameRoomRequest {
  readonly operation_id: string;
  readonly session_id: string;
}

export interface LeaveMiniGameRoomRequest {
  readonly operation_id: string;
}

export interface CancelMiniGameSessionRequest {
  readonly operation_id: string;
}

export interface MiniGameRoomClient {
  readonly fetchDefinitions: () => Promise<MiniGameDefinitionsResponse>;
  readonly fetchRoom: (roomId: string) => Promise<MiniGameRoomResponse>;
  readonly createRoom: (request: CreateMiniGameRoomRequest) => Promise<MiniGameRoomResponse>;
  readonly joinRoom: (roomId: string, request: JoinMiniGameRoomRequest) => Promise<MiniGameRoomResponse>;
  readonly startRoom: (roomId: string, request: StartMiniGameRoomRequest) => Promise<MiniGameSessionResponse>;
  readonly leaveRoom: (roomId: string, request: LeaveMiniGameRoomRequest) => Promise<MiniGameRoomResponse>;
  readonly cancelSession: (sessionId: string, request: CancelMiniGameSessionRequest) => Promise<MiniGameSessionResponse>;
}

export interface MiniGameRoomInput {
  readonly definitions: MiniGameDefinitionsResponse;
  readonly room?: MiniGameRoomDto | null;
  readonly currentCharacterId: string;
  readonly selectedDefinitionId?: string | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface MiniGameRoomStateModel {
  readonly screen: "mini-game-room";
  readonly title: string;
  readonly room: MiniGameRoomViewModel | null;
  readonly definitions: readonly MiniGameDefinitionViewModel[];
  readonly warnings: readonly MiniGameTrustWarningViewModel[];
  readonly actions: readonly MiniGameRoomActionViewModel[];
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface MiniGameRoomViewModel {
  readonly roomId: string;
  readonly definitionName: string;
  readonly state: MiniGameRoomState;
  readonly stateLabel: string;
  readonly capacityText: string;
  readonly currentUserJoined: boolean;
  readonly currentUserHost: boolean;
  readonly participants: readonly MiniGameParticipantViewModel[];
}

export interface MiniGameDefinitionViewModel {
  readonly definitionId: string;
  readonly name: string;
  readonly selected: boolean;
  readonly limitsText: string;
  readonly locationRuleText: string;
}

export interface MiniGameParticipantViewModel {
  readonly characterId: string;
  readonly label: string;
  readonly state: MiniGameParticipantState;
  readonly self: boolean;
  readonly trustWarning: MiniGameTrustWarning;
}

export interface MiniGameTrustWarningViewModel {
  readonly scope: "self" | "opponent";
  readonly characterId: string;
  readonly text: string;
  readonly participationAllowed: true;
}

export interface MiniGameRoomActionViewModel {
  readonly kind: MiniGameRoomActionKind;
  readonly label: string;
  readonly enabled: boolean;
  readonly reason: string | null;
  readonly contract: MiniGameActionContract;
}

export interface MiniGameActionContract {
  readonly endpoint: string;
  readonly requiresOperationId: true;
  readonly requestFields: readonly string[];
  readonly responseDto: "MiniGameDefinitionsResponse" | "MiniGameRoomResponse" | "MiniGameSessionResponse";
}

export interface MiniGameRoomCommandBase {
  readonly client: MiniGameRoomClient;
  readonly operationId: string;
}

export interface CreateMiniGameRoomCommand extends MiniGameRoomCommandBase {
  readonly definitionId: string;
  readonly roomId: string;
  readonly participantId: string;
  readonly capacity?: number;
}

export interface JoinMiniGameRoomCommand extends MiniGameRoomCommandBase {
  readonly roomId: string;
  readonly participantId: string;
}

export interface StartMiniGameRoomCommand extends MiniGameRoomCommandBase {
  readonly roomId: string;
  readonly sessionId: string;
}

export interface LeaveMiniGameRoomCommand extends MiniGameRoomCommandBase {
  readonly roomId: string;
}

export interface CancelMiniGameSessionCommand extends MiniGameRoomCommandBase {
  readonly sessionId: string;
}

export const miniGameTrustWarningCopy = {
  selfRestricted: "Ваш уровень доверия низкий. В MVP участие разрешено, но другим игрокам будет показано предупреждение.",
  opponentRestricted: "Возможно, вы играете с читером. Это предупреждение не блокирует участие в MVP.",
  selfReviewRequired: "Ваш профиль доверия требует проверки. В MVP участие разрешено.",
  opponentReviewRequired: "Участник требует проверки доверия. В MVP участие разрешено."
} as const;

export function createMiniGameRoomState(input: MiniGameRoomInput): MiniGameRoomStateModel {
  const selectedDefinitionId = input.selectedDefinitionId
    ?? input.room?.definition_id
    ?? input.definitions.definitions[0]?.definition_id
    ?? null;
  const definitions = input.definitions.definitions.map((definition) => ({
    definitionId: definition.definition_id,
    name: definition.name,
    selected: definition.definition_id === selectedDefinitionId,
    limitsText: `${definition.min_participants}-${definition.max_participants} участника`,
    locationRuleText: definition.requires_social_spot ? "Старт из social spot" : "Старт по verified location"
  }));
  const room = input.room ? toRoomViewModel(input.room, input.currentCharacterId) : null;

  return {
    screen: "mini-game-room",
    title: room?.definitionName ?? definitions.find((definition) => definition.selected)?.name ?? "Мини-игры",
    room,
    definitions,
    warnings: room ? trustWarningsForRoom(room) : [],
    actions: actionsForRoom({ room, selectedDefinitionId }),
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    },
    diagnostics: diagnosticsForInput(input)
  };
}

export async function loadMiniGameRoomState(
  client: MiniGameRoomClient,
  input: Omit<MiniGameRoomInput, "definitions" | "room"> & { readonly roomId?: string | null }
): Promise<MiniGameRoomStateModel> {
  const definitions = await client.fetchDefinitions();
  const room = input.roomId ? (await client.fetchRoom(input.roomId)).room : null;
  return createMiniGameRoomState({ ...input, definitions, room });
}

export function createMiniGameRoom(command: CreateMiniGameRoomCommand): Promise<MiniGameRoomResponse> {
  return command.client.createRoom({
    operation_id: command.operationId,
    definition_id: command.definitionId,
    room_id: command.roomId,
    participant_id: command.participantId,
    capacity: command.capacity
  });
}

export function joinMiniGameRoom(command: JoinMiniGameRoomCommand): Promise<MiniGameRoomResponse> {
  return command.client.joinRoom(command.roomId, {
    operation_id: command.operationId,
    participant_id: command.participantId
  });
}

export function startMiniGameRoom(command: StartMiniGameRoomCommand): Promise<MiniGameSessionResponse> {
  return command.client.startRoom(command.roomId, {
    operation_id: command.operationId,
    session_id: command.sessionId
  });
}

export function leaveMiniGameRoom(command: LeaveMiniGameRoomCommand): Promise<MiniGameRoomResponse> {
  return command.client.leaveRoom(command.roomId, { operation_id: command.operationId });
}

export function cancelMiniGameSession(command: CancelMiniGameSessionCommand): Promise<MiniGameSessionResponse> {
  return command.client.cancelSession(command.sessionId, { operation_id: command.operationId });
}

export function renderMiniGameRoomHtml(state: MiniGameRoomStateModel): string {
  const definitions = state.definitions.map((definition) => `<button class="synaps-mini-game__definition" data-testid="mini-game-definition" data-definition-id="${escapeHtml(definition.definitionId)}" aria-pressed="${definition.selected ? "true" : "false"}"><strong>${escapeHtml(definition.name)}</strong><span>${escapeHtml(definition.limitsText)}</span><small>${escapeHtml(definition.locationRuleText)}</small></button>`).join("");
  const participants = state.room
    ? state.room.participants.map((participant) => `<li class="synaps-mini-game__participant" data-character-id="${escapeHtml(participant.characterId)}" data-self="${participant.self ? "true" : "false"}"><span>${escapeHtml(participant.label)}</span><small>${escapeHtml(participant.state === "joined" ? "в комнате" : "вышел")}</small></li>`).join("")
    : `<li class="synaps-mini-game__participant synaps-mini-game__participant--empty">Комната еще не создана.</li>`;
  const warnings = state.warnings.length > 0
    ? state.warnings.map((warning) => `<aside class="synaps-mini-game__warning" data-testid="mini-game-trust-warning" data-scope="${warning.scope}" data-participation-allowed="true">${escapeHtml(warning.text)}</aside>`).join("")
    : `<aside class="synaps-mini-game__trust-ok" data-testid="mini-game-trust-ok">Ограничений доверия для участников не видно.</aside>`;
  const actions = state.actions.map((action) => `<button class="synaps-mini-game__action" data-testid="mini-game-action-${action.kind}" data-action="${action.kind}"${action.enabled ? "" : " disabled aria-disabled=\"true\""}>${escapeHtml(action.label)}</button>`).join("");
  const roomMeta = state.room
    ? `<section class="synaps-mini-game__room" data-room-state="${state.room.state}"><span>${escapeHtml(state.room.stateLabel)}</span><strong>${escapeHtml(state.room.capacityText)}</strong></section>`
    : `<section class="synaps-mini-game__room" data-room-state="none"><span>Выберите игру</span><strong>Комната появится после создания</strong></section>`;
  const diagnostics = state.diagnostics.length > 0
    ? `<aside class="synaps-mini-game__diagnostic" data-testid="mini-game-diagnostic">Mini-game DTO needs review</aside>`
    : "";

  return `<main class="synaps-mini-game synaps-mini-game--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}"><header class="synaps-mini-game__header"><span>Мини-игры рядом</span><h1>${escapeHtml(state.title)}</h1><p>Комнаты используют backend verified-location. Клиент показывает только решение и предупреждения доверия.</p></header>${roomMeta}<section class="synaps-mini-game__definitions" aria-label="Доступные мини-игры">${definitions}</section><section class="synaps-mini-game__trust" aria-label="Предупреждения доверия">${warnings}</section><ul class="synaps-mini-game__participants" aria-label="Участники комнаты">${participants}</ul>${diagnostics}<footer class="synaps-mini-game__actions">${actions}</footer></main>`;
}

export const miniGameRoomCss = `
.synaps-mini-game{min-height:100svh;background:#09110f;color:#f4f7f2;font:500 15px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 92px);box-sizing:border-box;display:grid;align-content:start;gap:14px}
.synaps-mini-game__header{display:grid;gap:5px}.synaps-mini-game__header span{color:#93a49d;font-size:13px}.synaps-mini-game__header h1{margin:0;font-size:28px;letter-spacing:-.035em}.synaps-mini-game__header p{margin:0;color:#b7c4bf;font-size:13px;max-width:36rem}
.synaps-mini-game__room{display:flex;justify-content:space-between;gap:10px;align-items:end;border-bottom:1px solid rgba(244,247,242,.12);padding-bottom:11px}.synaps-mini-game__room span{color:#9bd8b5}.synaps-mini-game__room strong{font-size:13px;color:#b7c4bf;text-align:right}
.synaps-mini-game__definitions{display:flex;gap:8px;overflow:auto;scrollbar-width:none}.synaps-mini-game__definitions::-webkit-scrollbar{display:none}.synaps-mini-game__definition{min-width:168px;text-align:left;border:1px solid rgba(244,247,242,.14);border-radius:18px;background:rgba(244,247,242,.055);color:#f4f7f2;padding:12px;display:grid;gap:3px;font:inherit;touch-action:manipulation}.synaps-mini-game__definition[aria-pressed="true"]{border-color:#9bd8b5;background:rgba(155,216,181,.13)}.synaps-mini-game__definition span,.synaps-mini-game__definition small{color:#aabbb4}
.synaps-mini-game__trust{display:grid;gap:8px}.synaps-mini-game__warning{border-left:2px solid #ffd98a;background:rgba(255,217,138,.09);color:#ffe9ad;border-radius:0 14px 14px 0;padding:10px 12px}.synaps-mini-game__trust-ok{color:#93a49d;font-size:13px}
.synaps-mini-game__participants{list-style:none;margin:0;padding:0;display:grid;gap:9px}.synaps-mini-game__participant{display:flex;justify-content:space-between;gap:12px;align-items:center}.synaps-mini-game__participant span{font-weight:700}.synaps-mini-game__participant small{color:#93a49d}.synaps-mini-game__participant[data-self="true"] span::after{content:" · вы";color:#9bd8b5;font-weight:650}.synaps-mini-game__participant--empty{color:#93a49d}
.synaps-mini-game__diagnostic{color:#ffd98a;font-size:13px}.synaps-mini-game__actions{position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(to top,#09110f 80%,rgba(9,17,15,0));display:flex;gap:8px;overflow:auto;box-sizing:border-box}.synaps-mini-game__action{min-height:50px;min-width:112px;border:0;border-radius:16px;background:#9bd8b5;color:#07100d;font:750 15px/1 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:0 14px}.synaps-mini-game__action:disabled{background:#2b3833;color:#7e8d86}
`;

export const safeMockMiniGameDefinitions = {
  definitions: [{
    definition_id: "definition-1",
    key: "local_quiz",
    name: "Local Quiz",
    min_participants: 2,
    max_participants: 3,
    requires_social_spot: true
  }]
} as const satisfies MiniGameDefinitionsResponse;

export const safeMockMiniGameRoom = {
  room_id: "room-1",
  definition_id: "definition-1",
  definition_name: "Local Quiz",
  host_character_id: "character-me",
  state: "waiting",
  capacity: 3,
  participant_count: 2,
  participants: [{
    participant_id: "participant-me",
    character_id: "character-me",
    nickname: "Вы",
    state: "joined",
    trust_warning_category: "restricted"
  }, {
    participant_id: "participant-neighbor",
    character_id: "character-neighbor",
    nickname: "Мира",
    state: "joined",
    trust_warning_category: "restricted"
  }]
} as const satisfies MiniGameRoomDto;

export const safeMockMiniGameSession = {
  session_id: "session-1",
  room_id: "room-1",
  definition_id: "definition-1",
  state: "active",
  started_at: "2026-04-29T00:00:00.000Z",
  ended_at: null
} as const satisfies MiniGameSessionDto;

export function createSafeMockMiniGameRoomClient(options: {
  readonly definitions?: MiniGameDefinitionsResponse;
  readonly room?: MiniGameRoomDto;
  readonly session?: MiniGameSessionDto;
  readonly revision?: string;
} = {}): MiniGameRoomClient {
  let room = options.room ?? safeMockMiniGameRoom;
  let session = options.session ?? safeMockMiniGameSession;
  const definitions = options.definitions ?? safeMockMiniGameDefinitions;
  const response = (): MiniGameRoomResponse => ({ room, revision: options.revision ?? "1" });
  const sessionResponse = (): MiniGameSessionResponse => ({ session, revision: options.revision ?? "1" });

  return {
    fetchDefinitions: async () => definitions,
    fetchRoom: async () => response(),
    createRoom: async (request) => {
      const definition = definitions.definitions.find((item) => item.definition_id === request.definition_id) ?? definitions.definitions[0];
      room = {
        room_id: request.room_id,
        definition_id: definition?.definition_id ?? request.definition_id,
        definition_name: definition?.name ?? "Мини-игра",
        host_character_id: "character-me",
        state: "waiting",
        capacity: request.capacity ?? definition?.max_participants ?? 2,
        participant_count: 1,
        participants: [selfParticipant(request.participant_id)]
      };
      return response();
    },
    joinRoom: async (_roomId, request) => {
      room = { ...room, participant_count: room.participant_count + 1, participants: [...room.participants, selfParticipant(request.participant_id)] };
      return response();
    },
    startRoom: async (_roomId, request) => {
      room = { ...room, state: "started" };
      session = { ...session, session_id: request.session_id, room_id: room.room_id, definition_id: room.definition_id, state: "active" };
      return sessionResponse();
    },
    leaveRoom: async () => {
      room = { ...room, participants: room.participants.map((participant) => participant.character_id === "character-me" ? { ...participant, state: "left" } : participant) };
      return response();
    },
    cancelSession: async (sessionId) => {
      session = { ...session, session_id: sessionId, state: "cancelled", ended_at: new Date(0).toISOString() };
      return sessionResponse();
    }
  };
}

function toRoomViewModel(room: MiniGameRoomDto, currentCharacterId: string): MiniGameRoomViewModel {
  const participants = room.participants.map((participant) => ({
    characterId: participant.character_id,
    label: participant.nickname?.trim() || shortCharacterId(participant.character_id),
    state: participant.state,
    self: participant.character_id === currentCharacterId,
    trustWarning: participant.trust_warning_category
  }));

  return {
    roomId: room.room_id,
    definitionName: room.definition_name,
    state: room.state,
    stateLabel: stateLabel(room.state),
    capacityText: `${room.participant_count}/${room.capacity}`,
    currentUserJoined: participants.some((participant) => participant.self && participant.state === "joined"),
    currentUserHost: room.host_character_id === currentCharacterId,
    participants
  };
}

function trustWarningsForRoom(room: MiniGameRoomViewModel): readonly MiniGameTrustWarningViewModel[] {
  return room.participants.flatMap((participant) => {
    if (participant.trustWarning === "none") {
      return [];
    }
    const scope = participant.self ? "self" : "opponent";
    return [{
      scope,
      characterId: participant.characterId,
      text: warningText(scope, participant.trustWarning),
      participationAllowed: true
    }];
  });
}

function actionsForRoom(input: { readonly room: MiniGameRoomViewModel | null; readonly selectedDefinitionId: string | null }): readonly MiniGameRoomActionViewModel[] {
  if (!input.room) {
    return [action("create", "Создать", input.selectedDefinitionId !== null, input.selectedDefinitionId ? null : "Нет активной mini-game definition")];
  }
  const room = input.room;
  return [
    action("join", "Войти", room.state === "waiting" && !room.currentUserJoined, room.currentUserJoined ? "Вы уже в комнате" : stateActionReason(room.state)),
    action("start", "Старт", room.state === "waiting" && room.currentUserHost, room.currentUserHost ? stateActionReason(room.state) : "Стартует только host"),
    action("leave", "Выйти", (room.state === "waiting" || room.state === "started") && room.currentUserJoined, room.currentUserJoined ? stateActionReasonForLeave(room.state) : "Вы не участник"),
    action("cancel", "Отменить", (room.state === "waiting" || room.state === "started") && room.currentUserHost, room.currentUserHost ? stateActionReasonForLeave(room.state) : "Отменяет только host")
  ];
}

function action(kind: MiniGameRoomActionKind, label: string, enabled: boolean, reason: string | null): MiniGameRoomActionViewModel {
  return { kind, label, enabled, reason: enabled ? null : reason, contract: actionContract(kind) };
}

function actionContract(kind: MiniGameRoomActionKind): MiniGameActionContract {
  if (kind === "create") {
    return { endpoint: "/api/v1/mini-games/rooms", requiresOperationId: true, requestFields: ["operation_id", "definition_id", "room_id", "participant_id"], responseDto: "MiniGameRoomResponse" };
  }
  if (kind === "join") {
    return { endpoint: "/api/v1/mini-games/rooms/{room_id}/join", requiresOperationId: true, requestFields: ["operation_id", "participant_id"], responseDto: "MiniGameRoomResponse" };
  }
  if (kind === "start") {
    return { endpoint: "/api/v1/mini-games/rooms/{room_id}/start", requiresOperationId: true, requestFields: ["operation_id", "session_id"], responseDto: "MiniGameSessionResponse" };
  }
  if (kind === "leave") {
    return { endpoint: "/api/v1/mini-games/rooms/{room_id}/leave", requiresOperationId: true, requestFields: ["operation_id"], responseDto: "MiniGameRoomResponse" };
  }
  return { endpoint: "/api/v1/mini-games/sessions/{session_id}/cancel", requiresOperationId: true, requestFields: ["operation_id"], responseDto: "MiniGameSessionResponse" };
}

function diagnosticsForInput(input: MiniGameRoomInput): readonly string[] {
  const diagnostics = [];
  if (input.room && input.room.participant_count !== input.room.participants.filter((participant) => participant.state === "joined").length) {
    diagnostics.push("mini-game-participant-count-mismatch");
  }
  if (input.room && input.room.participants.some((participant) => !["none", "restricted", "review_required"].includes(participant.trust_warning_category))) {
    diagnostics.push("mini-game-trust-warning-contract-mismatch");
  }
  return diagnostics;
}

function warningText(scope: "self" | "opponent", warning: MiniGameTrustWarning): string {
  if (scope === "self" && warning === "restricted") {
    return miniGameTrustWarningCopy.selfRestricted;
  }
  if (scope === "opponent" && warning === "restricted") {
    return miniGameTrustWarningCopy.opponentRestricted;
  }
  return scope === "self" ? miniGameTrustWarningCopy.selfReviewRequired : miniGameTrustWarningCopy.opponentReviewRequired;
}

function stateLabel(state: MiniGameRoomState): string {
  if (state === "waiting") {
    return "Ожидаем участников";
  }
  if (state === "started") {
    return "Сессия началась";
  }
  if (state === "cancelled") {
    return "Комната отменена";
  }
  return "Комната истекла";
}

function stateActionReason(state: MiniGameRoomState): string | null {
  return state === "waiting" ? null : "Комната уже не ждет участников";
}

function stateActionReasonForLeave(state: MiniGameRoomState): string | null {
  return state === "waiting" || state === "started" ? null : "Комната закрыта";
}

function selfParticipant(participantId: string): MiniGameParticipantDto {
  return {
    participant_id: participantId,
    character_id: "character-me",
    nickname: "Вы",
    state: "joined",
    trust_warning_category: "none"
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

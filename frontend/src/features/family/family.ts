export const familyFounderCount = 5;
export const familyFounderFriendshipPairs = 10;
export const familyLeaveDurationDays = 7;

export type FamilyType = "state" | "white";
export type FamilyMemberRole = "elder" | "member";
export type FamilyMemberState = "active" | "leaving" | "left";
export type FamilyInviteState = "pending" | "accepted" | "rejected" | "expired";
export type FamilyLeaveState = "none" | "requested" | "cancelled" | "completed";
export type FamilyFeedbackKind = "idle" | "sent" | "denied";

export interface FamilyDto {
  readonly family_id: string;
  readonly name: string;
  readonly tag: string;
  readonly type: FamilyType;
  readonly color: "state" | "white";
  readonly revision: string;
}

export interface FamilyFounderCandidateDto {
  readonly character_id: string;
  readonly nickname?: string | null;
  readonly friendship_pair_count: number;
  readonly eligible: boolean;
  readonly reason_code?: string | null;
}

export interface FamilyFounderCheckResponse {
  readonly required_founders: typeof familyFounderCount;
  readonly required_friendship_pairs: typeof familyFounderFriendshipPairs;
  readonly candidates: readonly FamilyFounderCandidateDto[];
  readonly can_create: boolean;
  readonly decision_code?: string | null;
  readonly revision: string;
}

export interface FamilyMemberDto {
  readonly family_id: string;
  readonly character_id: string;
  readonly nickname?: string | null;
  readonly role: FamilyMemberRole;
  readonly state: FamilyMemberState;
  readonly leave_requested_at?: string | null;
  readonly leave_completes_at?: string | null;
  readonly revision: string;
}

export interface FamilyInviteDto {
  readonly invite_id: string;
  readonly family_id: string;
  readonly family_name?: string | null;
  readonly invited_character_id: string;
  readonly invited_by_character_id: string;
  readonly inviter_nickname?: string | null;
  readonly state: FamilyInviteState;
  readonly expires_at?: string | null;
  readonly revision: string;
}

export interface FamilyLeaveDto {
  readonly state: FamilyLeaveState;
  readonly requested_at?: string | null;
  readonly completes_at?: string | null;
  readonly completed_at?: string | null;
}

export interface FamilyResponse {
  readonly family: FamilyDto;
}

export interface FamilyMemberResponse {
  readonly member: FamilyMemberDto;
  readonly idempotency: FamilyIdempotencyDto;
}

export interface FamilyInviteResponse {
  readonly invite: FamilyInviteDto;
  readonly member?: FamilyMemberDto;
  readonly idempotency: FamilyIdempotencyDto;
}

export interface CreateFamilyRequest {
  readonly operation_id: string;
  readonly name: string;
  readonly tag: string;
  readonly type: "white";
  readonly founder_character_ids: readonly string[];
}

export interface CreateFamilyInviteRequest {
  readonly operation_id: string;
  readonly invite_id: string;
  readonly invited_character_id: string;
}

export interface AnswerFamilyInviteRequest {
  readonly operation_id: string;
}

export interface CreateFamilyLeaveRequest {
  readonly operation_id: string;
}

export interface CancelFamilyLeaveRequest {
  readonly operation_id: string;
}

export interface FamilyIdempotencyDto {
  readonly operation_id: string;
  readonly replayed: boolean;
}

export interface FamilyClient {
  readonly checkFounders: (characterIds: readonly string[]) => Promise<FamilyFounderCheckResponse>;
  readonly createFamily: (request: CreateFamilyRequest) => Promise<FamilyResponse & { readonly idempotency: FamilyIdempotencyDto }>;
  readonly createInvite: (familyId: string, request: CreateFamilyInviteRequest) => Promise<FamilyInviteResponse>;
  readonly acceptInvite: (familyId: string, inviteId: string, request: AnswerFamilyInviteRequest) => Promise<FamilyInviteResponse>;
  readonly rejectInvite: (familyId: string, inviteId: string, request: AnswerFamilyInviteRequest) => Promise<FamilyInviteResponse>;
  readonly requestLeave: (familyId: string, request: CreateFamilyLeaveRequest) => Promise<FamilyMemberResponse>;
  readonly cancelLeave: (familyId: string, request: CancelFamilyLeaveRequest) => Promise<FamilyMemberResponse>;
}

export interface FamilyInput {
  readonly currentFamily?: FamilyDto | null;
  readonly founderCheck: FamilyFounderCheckResponse;
  readonly founderCharacterIds: readonly string[];
  readonly members: readonly FamilyMemberDto[];
  readonly invites: readonly FamilyInviteDto[];
  readonly currentCharacterId: string;
  readonly leave?: FamilyLeaveDto | null;
  readonly feedback?: FamilyFeedback | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface FamilyState {
  readonly screen: "family";
  readonly title: string;
  readonly foundation: FamilyFoundationViewModel;
  readonly members: readonly FamilyMemberViewModel[];
  readonly invites: readonly FamilyInviteViewModel[];
  readonly leave: FamilyLeaveViewModel;
  readonly feedback: FamilyFeedback;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface FamilyFoundationViewModel {
  readonly familyId: string | null;
  readonly familyName: string;
  readonly tag: string;
  readonly typeLabel: string;
  readonly founderCountText: string;
  readonly friendshipMeshText: string;
  readonly canCreate: boolean;
  readonly createLabel: string;
  readonly reason: string;
  readonly contract: {
    readonly checkEndpoint: "/api/v1/families/check-founders";
    readonly createEndpoint: "/api/v1/families";
    readonly requiresOperationId: true;
    readonly founderCount: typeof familyFounderCount;
    readonly createRequestFields: readonly ["operation_id", "name", "tag", "type", "founder_character_ids"];
  };
}

export interface FamilyMemberViewModel {
  readonly characterId: string;
  readonly label: string;
  readonly roleLabel: "старейшина" | "участник";
  readonly stateLabel: string;
  readonly leaving: boolean;
}

export interface FamilyInviteViewModel {
  readonly inviteId: string;
  readonly familyId: string;
  readonly title: string;
  readonly state: FamilyInviteState;
  readonly actionRequired: boolean;
  readonly acceptLabel: string;
  readonly rejectLabel: string;
  readonly contract: {
    readonly acceptEndpoint: "/api/v1/families/{family_id}/invites/{invite_id}/accept";
    readonly rejectEndpoint: "/api/v1/families/{family_id}/invites/{invite_id}/reject";
    readonly requiresOperationId: true;
    readonly requestFields: readonly ["operation_id"];
  };
}

export interface FamilyLeaveViewModel {
  readonly state: FamilyLeaveState;
  readonly title: string;
  readonly detail: string;
  readonly requestEnabled: boolean;
  readonly cancelEnabled: boolean;
  readonly completeVisible: boolean;
  readonly contract: {
    readonly requestEndpoint: "/api/v1/families/{family_id}/leave-requests";
    readonly cancelEndpoint: "/api/v1/families/{family_id}/leave-requests/me";
    readonly requiresOperationId: true;
    readonly durationDays: typeof familyLeaveDurationDays;
    readonly requestFields: readonly ["operation_id"];
  };
}

export interface FamilyFeedback {
  readonly kind: FamilyFeedbackKind;
  readonly text: string;
  readonly animation: "none" | "family-denied-pulse";
  readonly code: string | null;
}

export interface CreateFamilyCommand {
  readonly client: FamilyClient;
  readonly operationId: string;
  readonly name: string;
  readonly tag: string;
  readonly founderCharacterIds: readonly string[];
  readonly founderCheck: FamilyFounderCheckResponse;
}

export interface CreateFamilyInviteCommand {
  readonly client: FamilyClient;
  readonly operationId: string;
  readonly familyId: string;
  readonly inviteId: string;
  readonly invitedCharacterId: string;
}

export interface AnswerFamilyInviteCommand {
  readonly client: FamilyClient;
  readonly operationId: string;
  readonly familyId: string;
  readonly inviteId: string;
}

export interface FamilyLeaveCommand {
  readonly client: FamilyClient;
  readonly operationId: string;
  readonly familyId: string;
}

export type FamilyCommandResult<TResponse> =
  | { readonly ok: true; readonly response: TResponse; readonly feedback: FamilyFeedback }
  | { readonly ok: false; readonly feedback: FamilyFeedback };

export const familyCopy = {
  exactFounders: "Семью создают ровно 5 основателей.",
  fullMesh: "Нужны все 10 связей дружбы между основателями.",
  backendLocation: "Место встречи проверяет backend; UI не показывает точные координаты и доказательства геопозиции.",
  createReady: "Можно отправить заявку на создание белой семьи.",
  createLocked: "Состав основателей еще не готов.",
  leaveNone: "Вы активный участник семьи.",
  leaveRequested: "Заявка на выход идет 7 дней. До завершения ее можно отменить.",
  leaveCancelled: "Заявка на выход отменена. Участие остается активным.",
  leaveCompleted: "Выход завершен. Участие в семье прекращено.",
  operationRequired: "operation_id обязателен для семейных действий."
} as const;

export function createFamilyState(input: FamilyInput): FamilyState {
  const currentFamily = input.currentFamily ?? null;
  const leave = input.leave ?? leaveFromMember(input.members.find((member) => member.character_id === input.currentCharacterId) ?? null);
  const diagnostics = familyDiagnostics(input);

  return {
    screen: "family",
    title: currentFamily ? `Семья ${currentFamily.name}` : "Создание семьи",
    foundation: {
      familyId: currentFamily?.family_id ?? null,
      familyName: currentFamily?.name ?? "Новая семья",
      tag: currentFamily?.tag ?? "WHITE",
      typeLabel: currentFamily?.type === "state" ? "Государство" : "Белая семья MVP",
      founderCountText: `${input.founderCharacterIds.length}/${familyFounderCount} основателей`,
      friendshipMeshText: `${countEligibleFounderPairs(input.founderCheck)}/${familyFounderFriendshipPairs} связей дружбы`,
      canCreate: input.founderCheck.can_create && input.founderCharacterIds.length === familyFounderCount,
      createLabel: input.founderCheck.can_create && input.founderCharacterIds.length === familyFounderCount ? "Создать белую семью" : "Состав не готов",
      reason: foundationReason(input.founderCheck, input.founderCharacterIds.length),
      contract: {
        checkEndpoint: "/api/v1/families/check-founders",
        createEndpoint: "/api/v1/families",
        requiresOperationId: true,
        founderCount: familyFounderCount,
        createRequestFields: ["operation_id", "name", "tag", "type", "founder_character_ids"]
      }
    },
    members: input.members.map(toMemberViewModel),
    invites: input.invites.map((invite) => toInviteViewModel(invite, input.currentCharacterId)),
    leave: toLeaveViewModel(leave, Boolean(currentFamily)),
    feedback: input.feedback ?? idleFeedback,
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    },
    diagnostics
  };
}

export async function createFamily(command: CreateFamilyCommand): Promise<FamilyCommandResult<FamilyResponse & { readonly idempotency: FamilyIdempotencyDto }>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyCopy.operationRequired) };
  }
  if (command.founderCharacterIds.length !== familyFounderCount || command.founderCheck.required_founders !== familyFounderCount || !command.founderCheck.can_create) {
    return { ok: false, feedback: deniedFeedback("FAMILY_FOUNDERS_COUNT_INVALID", foundationReason(command.founderCheck, command.founderCharacterIds.length)) };
  }

  try {
    const response = await command.client.createFamily({
      operation_id: command.operationId,
      name: command.name.trim(),
      tag: command.tag.trim().toUpperCase(),
      type: "white",
      founder_character_ids: command.founderCharacterIds
    });
    return { ok: true, response, feedback: sentFeedback("Семья создана. Основатели стали старейшинами.") };
  } catch (error) {
    const code = error instanceof FamilyClientError ? error.code : "FAMILY_FOUNDERS_NOT_FULL_MESH";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function createFamilyInvite(command: CreateFamilyInviteCommand): Promise<FamilyCommandResult<FamilyInviteResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyCopy.operationRequired) };
  }
  try {
    const response = await command.client.createInvite(command.familyId, {
      operation_id: command.operationId,
      invite_id: command.inviteId,
      invited_character_id: command.invitedCharacterId
    });
    return { ok: true, response, feedback: sentFeedback("Приглашение отправлено.") };
  } catch (error) {
    const code = error instanceof FamilyClientError ? error.code : "FAMILY_ELDER_ONLY";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function acceptFamilyInvite(command: AnswerFamilyInviteCommand): Promise<FamilyCommandResult<FamilyInviteResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyCopy.operationRequired) };
  }
  try {
    const response = await command.client.acceptInvite(command.familyId, command.inviteId, { operation_id: command.operationId });
    return { ok: true, response, feedback: sentFeedback("Приглашение принято. Вы участник семьи.") };
  } catch (error) {
    const code = error instanceof FamilyClientError ? error.code : "FAMILY_INVITE_NOT_AVAILABLE";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function rejectFamilyInvite(command: AnswerFamilyInviteCommand): Promise<FamilyCommandResult<FamilyInviteResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyCopy.operationRequired) };
  }
  try {
    const response = await command.client.rejectInvite(command.familyId, command.inviteId, { operation_id: command.operationId });
    return { ok: true, response, feedback: sentFeedback("Приглашение отклонено.") };
  } catch (error) {
    const code = error instanceof FamilyClientError ? error.code : "FAMILY_INVITE_NOT_AVAILABLE";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function requestFamilyLeave(command: FamilyLeaveCommand): Promise<FamilyCommandResult<FamilyMemberResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyCopy.operationRequired) };
  }
  try {
    const response = await command.client.requestLeave(command.familyId, { operation_id: command.operationId });
    return { ok: true, response, feedback: sentFeedback(familyCopy.leaveRequested) };
  } catch (error) {
    const code = error instanceof FamilyClientError ? error.code : "FAMILY_LEAVE_ALREADY_REQUESTED";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export async function cancelFamilyLeave(command: FamilyLeaveCommand): Promise<FamilyCommandResult<FamilyMemberResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyCopy.operationRequired) };
  }
  try {
    const response = await command.client.cancelLeave(command.familyId, { operation_id: command.operationId });
    return { ok: true, response, feedback: sentFeedback(familyCopy.leaveCancelled) };
  } catch (error) {
    const code = error instanceof FamilyClientError ? error.code : "FAMILY_LEAVE_NOT_REQUESTED";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export function renderFamilyHtml(state: FamilyState): string {
  const founders = `<section class="synaps-family__foundation" data-testid="family-foundation"><h2>${escapeHtml(state.foundation.familyName)}</h2><p>${escapeHtml(state.foundation.reason)}</p><dl><div><dt>Основатели</dt><dd>${escapeHtml(state.foundation.founderCountText)}</dd></div><div><dt>Дружба</dt><dd>${escapeHtml(state.foundation.friendshipMeshText)}</dd></div><div><dt>Тип</dt><dd>${escapeHtml(state.foundation.typeLabel)}</dd></div></dl></section>`;
  const members = state.members.length > 0
    ? state.members.map((member) => `<li data-role="${member.roleLabel}" data-state="${member.stateLabel}"><span>${escapeHtml(member.label)}</span><strong>${escapeHtml(member.roleLabel)}</strong><small>${escapeHtml(member.stateLabel)}</small></li>`).join("")
    : `<li><span>Участники появятся после создания семьи.</span><strong>нет роли</strong><small>ожидание</small></li>`;
  const invites = state.invites.length > 0
    ? state.invites.map((invite) => `<article class="synaps-family__invite" data-testid="family-invite" data-state="${invite.state}"><p>${escapeHtml(invite.title)}</p><button${invite.actionRequired ? "" : " disabled"}>${escapeHtml(invite.acceptLabel)}</button><button${invite.actionRequired ? "" : " disabled"}>${escapeHtml(invite.rejectLabel)}</button></article>`).join("")
    : `<p class="synaps-family__muted">Нет активных приглашений.</p>`;
  const feedback = state.feedback.kind === "idle" ? "" : `<p class="synaps-family__feedback" data-testid="family-feedback" data-animation="${state.feedback.animation}" data-code="${escapeHtml(state.feedback.code ?? "")}">${escapeHtml(state.feedback.text)}</p>`;

  return `<main class="synaps-family synaps-family--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}">
  <header class="synaps-family__header"><span>Family</span><h1>${escapeHtml(state.title)}</h1><p>${escapeHtml(familyCopy.backendLocation)}</p></header>
  ${founders}
  <section class="synaps-family__members" data-testid="family-members"><h2>Участники и роли</h2><ul>${members}</ul></section>
  <section class="synaps-family__invites" data-testid="family-invites"><h2>Приглашения</h2>${invites}</section>
  <section class="synaps-family__leave" data-testid="family-leave" data-state="${state.leave.state}"><h2>${escapeHtml(state.leave.title)}</h2><p>${escapeHtml(state.leave.detail)}</p></section>
  ${feedback}
  <footer class="synaps-family__action"><button type="button" data-testid="family-create"${state.foundation.canCreate ? "" : " disabled"}>${escapeHtml(state.foundation.createLabel)}</button><small>${escapeHtml(state.foundation.reason)}</small></footer>
</main>`;
}

export const familyCss = `
.synaps-family{min-height:100svh;box-sizing:border-box;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 96px);background:var(--tg-theme-bg-color,#f6f2ea);color:var(--tg-theme-text-color,#171511);font:500 15px/1.4 Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:grid;gap:16px}
.synaps-family__header{display:grid;gap:6px}.synaps-family__header span{color:var(--tg-theme-hint-color,#777068);font-size:12px;letter-spacing:.12em;text-transform:uppercase}.synaps-family__header h1{margin:0;font-size:clamp(28px,8vw,40px);letter-spacing:-.045em;line-height:1}.synaps-family__header p,.synaps-family__muted{margin:0;color:var(--tg-theme-hint-color,#665f57)}
.synaps-family__foundation,.synaps-family__members,.synaps-family__invites,.synaps-family__leave{border-top:1px solid rgba(23,21,17,.12);padding-top:14px}.synaps-family h2{margin:0 0 9px;font-size:16px}.synaps-family__foundation p,.synaps-family__leave p{margin:0;color:var(--tg-theme-hint-color,#665f57)}.synaps-family dl{margin:14px 0 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.synaps-family dt{color:var(--tg-theme-hint-color,#665f57);font-size:12px}.synaps-family dd{margin:2px 0 0;font-weight:750}
.synaps-family ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}.synaps-family li{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:10px 0;border-top:1px solid rgba(23,21,17,.07)}.synaps-family li:first-child{border-top:0}.synaps-family li span{font-weight:650}.synaps-family li small{grid-column:1/-1;color:var(--tg-theme-hint-color,#665f57)}
.synaps-family__invite{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:10px 0;border-top:1px solid rgba(23,21,17,.07)}.synaps-family__invite p{margin:0}.synaps-family button{min-height:42px;border:0;border-radius:999px;background:var(--tg-theme-button-color,#28231e);color:var(--tg-theme-button-text-color,#fff);font-weight:750;padding:0 14px}.synaps-family button:disabled{opacity:.46}.synaps-family__feedback{margin:0;color:#9a5a12}.synaps-family__feedback[data-animation="family-denied-pulse"]{animation:synaps-family-denied .2s ease-out both}.synaps-family__action{position:fixed;left:0;right:0;bottom:0;display:grid;gap:7px;padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(to top,var(--tg-theme-bg-color,#f6f2ea) 76%,rgba(246,242,234,0));box-sizing:border-box}.synaps-family__action small{color:var(--tg-theme-hint-color,#665f57)}
@keyframes synaps-family-denied{from{transform:translateY(2px);opacity:.72}to{transform:translateY(0);opacity:1}}
`;

export function createSafeMockFamilyClient(options: {
  readonly founderCheck?: FamilyFounderCheckResponse;
  readonly family?: FamilyDto;
  readonly invite?: FamilyInviteDto;
  readonly member?: FamilyMemberDto;
  readonly deniedCode?: string | null;
} = {}): FamilyClient {
  const founderCheck = options.founderCheck ?? safeMockReadyFounderCheck;
  const family = options.family ?? safeMockWhiteFamily;
  const invite = options.invite ?? safeMockPendingFamilyInvite;
  const member = options.member ?? safeMockMember;
  const failIfNeeded = (): void => {
    if (options.deniedCode) {
      throw new FamilyClientError(options.deniedCode, deniedTextForErrorCode(options.deniedCode));
    }
  };
  return {
    checkFounders: async () => founderCheck,
    createFamily: async (request) => {
      failIfNeeded();
      return { family: { ...family, name: request.name, tag: request.tag, type: request.type, color: request.type }, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    createInvite: async (_familyId, request) => {
      failIfNeeded();
      return { invite: { ...invite, invite_id: request.invite_id, invited_character_id: request.invited_character_id }, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    acceptInvite: async (_familyId, inviteId, request) => {
      failIfNeeded();
      return { invite: { ...invite, invite_id: inviteId, state: "accepted" }, member, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    rejectInvite: async (_familyId, inviteId, request) => {
      failIfNeeded();
      return { invite: { ...invite, invite_id: inviteId, state: "rejected" }, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    requestLeave: async (familyId, request) => {
      failIfNeeded();
      return { member: { ...member, family_id: familyId, state: "leaving", leave_requested_at: "2026-04-29T00:00:00.000Z", leave_completes_at: "2026-05-06T00:00:00.000Z" }, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    cancelLeave: async (familyId, request) => {
      failIfNeeded();
      return { member: { ...member, family_id: familyId, state: "active", leave_requested_at: null, leave_completes_at: null }, idempotency: { operation_id: request.operation_id, replayed: false } };
    }
  };
}

export class FamilyClientError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyClientError";
  }
}

export const safeMockReadyFounderCheck = {
  required_founders: familyFounderCount,
  required_friendship_pairs: familyFounderFriendshipPairs,
  candidates: [
    { character_id: "00000000-0000-4000-8000-000000009101", nickname: "Вы", friendship_pair_count: 4, eligible: true },
    { character_id: "00000000-0000-4000-8000-000000009102", nickname: "Лиса", friendship_pair_count: 4, eligible: true },
    { character_id: "00000000-0000-4000-8000-000000009103", nickname: "Мир", friendship_pair_count: 4, eligible: true },
    { character_id: "00000000-0000-4000-8000-000000009104", nickname: "Сад", friendship_pair_count: 4, eligible: true },
    { character_id: "00000000-0000-4000-8000-000000009105", nickname: "Тихий", friendship_pair_count: 4, eligible: true }
  ],
  can_create: true,
  decision_code: null,
  revision: "1"
} as const satisfies FamilyFounderCheckResponse;

export const safeMockNotReadyFounderCheck = {
  ...safeMockReadyFounderCheck,
  candidates: safeMockReadyFounderCheck.candidates.slice(0, 4),
  can_create: false,
  decision_code: "FAMILY_FOUNDERS_COUNT_INVALID",
  revision: "2"
} as const satisfies FamilyFounderCheckResponse;

export const safeMockWhiteFamily = {
  family_id: "00000000-0000-4000-8000-000000009201",
  name: "Белые липы",
  tag: "LIPA",
  type: "white",
  color: "white",
  revision: "3"
} as const satisfies FamilyDto;

export const safeMockSystemFamily = {
  family_id: "00000000-0000-4000-8000-000000009200",
  name: "Государство",
  tag: "STATE",
  type: "state",
  color: "state",
  revision: "1"
} as const satisfies FamilyDto;

export const safeMockElder = {
  family_id: safeMockWhiteFamily.family_id,
  character_id: "00000000-0000-4000-8000-000000009101",
  nickname: "Вы",
  role: "elder",
  state: "active",
  revision: "4"
} as const satisfies FamilyMemberDto;

export const safeMockMember = {
  family_id: safeMockWhiteFamily.family_id,
  character_id: "00000000-0000-4000-8000-000000009106",
  nickname: "Новый участник",
  role: "member",
  state: "active",
  revision: "5"
} as const satisfies FamilyMemberDto;

export const safeMockLeavingMember = {
  ...safeMockMember,
  state: "leaving",
  leave_requested_at: "2026-04-29T00:00:00.000Z",
  leave_completes_at: "2026-05-06T00:00:00.000Z",
  revision: "6"
} as const satisfies FamilyMemberDto;

export const safeMockPendingFamilyInvite = {
  invite_id: "00000000-0000-4000-8000-000000009301",
  family_id: safeMockWhiteFamily.family_id,
  family_name: safeMockWhiteFamily.name,
  invited_character_id: "00000000-0000-4000-8000-000000009106",
  invited_by_character_id: safeMockElder.character_id,
  inviter_nickname: "Вы",
  state: "pending",
  expires_at: "2026-04-30T00:00:00.000Z",
  revision: "7"
} as const satisfies FamilyInviteDto;

const idleFeedback: FamilyFeedback = { kind: "idle", text: "", animation: "none", code: null };

function toMemberViewModel(member: FamilyMemberDto): FamilyMemberViewModel {
  return {
    characterId: member.character_id,
    label: member.nickname?.trim() || shortCharacterId(member.character_id),
    roleLabel: member.role === "elder" ? "старейшина" : "участник",
    stateLabel: member.state === "leaving" ? "выход запрошен" : member.state === "left" ? "вышел" : "активен",
    leaving: member.state === "leaving"
  };
}

function toInviteViewModel(invite: FamilyInviteDto, currentCharacterId: string): FamilyInviteViewModel {
  const actionRequired = invite.state === "pending" && invite.invited_character_id === currentCharacterId;
  return {
    inviteId: invite.invite_id,
    familyId: invite.family_id,
    title: invite.state === "pending"
      ? `${invite.inviter_nickname ?? "Старейшина"} приглашает в ${invite.family_name ?? "семью"}`
      : `Приглашение: ${inviteStateLabel(invite.state)}`,
    state: invite.state,
    actionRequired,
    acceptLabel: "Принять",
    rejectLabel: "Отклонить",
    contract: {
      acceptEndpoint: "/api/v1/families/{family_id}/invites/{invite_id}/accept",
      rejectEndpoint: "/api/v1/families/{family_id}/invites/{invite_id}/reject",
      requiresOperationId: true,
      requestFields: ["operation_id"]
    }
  };
}

function toLeaveViewModel(leave: FamilyLeaveDto, hasFamily: boolean): FamilyLeaveViewModel {
  const state = leave.state;
  return {
    state,
    title: state === "requested" ? "Выход запрошен" : state === "cancelled" ? "Выход отменен" : state === "completed" ? "Выход завершен" : "Участие",
    detail: leaveDetail(leave),
    requestEnabled: hasFamily && state !== "requested" && state !== "completed",
    cancelEnabled: hasFamily && state === "requested",
    completeVisible: state === "completed",
    contract: {
      requestEndpoint: "/api/v1/families/{family_id}/leave-requests",
      cancelEndpoint: "/api/v1/families/{family_id}/leave-requests/me",
      requiresOperationId: true,
      durationDays: familyLeaveDurationDays,
      requestFields: ["operation_id"]
    }
  };
}

function leaveFromMember(member: FamilyMemberDto | null): FamilyLeaveDto {
  if (!member) {
    return { state: "none" };
  }
  if (member.state === "leaving") {
    return { state: "requested", requested_at: member.leave_requested_at ?? null, completes_at: member.leave_completes_at ?? null };
  }
  if (member.state === "left") {
    return { state: "completed" };
  }
  return { state: "none" };
}

function leaveDetail(leave: FamilyLeaveDto): string {
  if (leave.state === "requested") {
    return leave.completes_at ? `${familyCopy.leaveRequested} Завершится: ${leave.completes_at}.` : familyCopy.leaveRequested;
  }
  if (leave.state === "cancelled") {
    return familyCopy.leaveCancelled;
  }
  if (leave.state === "completed") {
    return leave.completed_at ? `${familyCopy.leaveCompleted} ${leave.completed_at}.` : familyCopy.leaveCompleted;
  }
  return familyCopy.leaveNone;
}

function foundationReason(check: FamilyFounderCheckResponse, selectedCount: number): string {
  if (selectedCount !== familyFounderCount || check.required_founders !== familyFounderCount) {
    return familyCopy.exactFounders;
  }
  if (!check.can_create) {
    return check.decision_code === "FAMILY_FOUNDERS_NOT_FULL_MESH" ? familyCopy.fullMesh : familyCopy.createLocked;
  }
  return `${familyCopy.createReady} ${familyCopy.backendLocation}`;
}

function countEligibleFounderPairs(check: FamilyFounderCheckResponse): number {
  if (!check.can_create) {
    return Math.min(familyFounderFriendshipPairs, check.candidates.reduce((sum, candidate) => sum + Math.max(0, candidate.friendship_pair_count), 0) / 2);
  }
  return familyFounderFriendshipPairs;
}

function familyDiagnostics(input: FamilyInput): readonly string[] {
  const diagnostics: string[] = [];
  if (input.founderCheck.required_founders !== familyFounderCount) {
    diagnostics.push("family-founder-count-contract-mismatch");
  }
  if (input.founderCheck.required_friendship_pairs !== familyFounderFriendshipPairs) {
    diagnostics.push("family-full-mesh-contract-mismatch");
  }
  if (input.founderCheck.can_create && input.founderCharacterIds.length !== familyFounderCount) {
    diagnostics.push("family-create-ready-without-exact-founder-count");
  }
  return diagnostics;
}

function inviteStateLabel(state: FamilyInviteState): string {
  if (state === "accepted") {
    return "принято";
  }
  if (state === "rejected") {
    return "отклонено";
  }
  if (state === "expired") {
    return "истекло";
  }
  return "ожидает ответа";
}

function sentFeedback(text: string): FamilyFeedback {
  return { kind: "sent", text, animation: "none", code: null };
}

function deniedFeedback(code: string, text: string): FamilyFeedback {
  return { kind: "denied", text, animation: "family-denied-pulse", code };
}

function deniedTextForErrorCode(code: string): string {
  if (code === "FAMILY_FOUNDERS_COUNT_INVALID") {
    return familyCopy.exactFounders;
  }
  if (code === "FAMILY_FOUNDERS_NOT_FULL_MESH") {
    return familyCopy.fullMesh;
  }
  if (code === "FAMILY_ELDER_ONLY") {
    return "Только старейшина может приглашать в семью.";
  }
  if (code === "FAMILY_LEAVE_ALREADY_REQUESTED") {
    return familyCopy.leaveRequested;
  }
  return "Семейное действие недоступно. Проверьте состояние семьи.";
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

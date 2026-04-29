export const familyGovernanceCouncilSize = 5;

export type FamilyGovernanceDecisionType = "normal_decision" | "remove_member" | "remove_elder" | "restore_elder";
export type FamilyGovernanceVoteState = "open" | "approved" | "rejected" | "blocked";
export type FamilyGovernanceBallotChoice = "yes" | "no";
export type FamilyGovernanceFeedbackKind = "idle" | "sent" | "denied";

export interface FamilyGovernanceBallotDto {
  readonly elder_character_id: string;
  readonly elder_nickname?: string | null;
  readonly choice: FamilyGovernanceBallotChoice;
  readonly cast_at: string;
}

export interface FamilyGovernanceVoteDto {
  readonly vote_id: string;
  readonly family_id: string;
  readonly title: string;
  readonly decision_type: FamilyGovernanceDecisionType;
  readonly target_character_id?: string | null;
  readonly target_nickname?: string | null;
  readonly state: FamilyGovernanceVoteState;
  readonly threshold: number;
  readonly eligible_elder_character_ids: readonly string[];
  readonly ballots: readonly FamilyGovernanceBallotDto[];
  readonly created_at: string;
  readonly resolved_at?: string | null;
  readonly blocked_reason?: string | null;
  readonly revision: string;
}

export interface FamilyGovernanceIdempotencyDto {
  readonly operation_id: string;
  readonly replayed: boolean;
}

export interface FamilyGovernanceVoteResponse {
  readonly vote: FamilyGovernanceVoteDto;
  readonly idempotency: FamilyGovernanceIdempotencyDto;
}

export interface CastFamilyGovernanceBallotRequest {
  readonly operation_id: string;
  readonly choice: FamilyGovernanceBallotChoice;
}

export interface FamilyGovernanceClient {
  readonly castBallot: (familyId: string, voteId: string, request: CastFamilyGovernanceBallotRequest) => Promise<FamilyGovernanceVoteResponse>;
}

export interface FamilyGovernanceInput {
  readonly familyId: string;
  readonly familyName: string;
  readonly currentCharacterId: string;
  readonly currentCharacterIsElder: boolean;
  readonly activeElderCharacterIds: readonly string[];
  readonly removedElders?: readonly FamilyGovernanceRemovedElderDto[];
  readonly votes: readonly FamilyGovernanceVoteDto[];
  readonly feedback?: FamilyGovernanceFeedback | null;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface FamilyGovernanceRemovedElderDto {
  readonly character_id: string;
  readonly nickname?: string | null;
}

export interface FamilyGovernanceState {
  readonly screen: "family-governance";
  readonly title: string;
  readonly council: FamilyGovernanceCouncilViewModel;
  readonly proposal: FamilyGovernanceProposalViewModel;
  readonly votes: readonly FamilyGovernanceVoteViewModel[];
  readonly feedback: FamilyGovernanceFeedback;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface FamilyGovernanceCouncilViewModel {
  readonly activeCount: number;
  readonly requiredCount: typeof familyGovernanceCouncilSize;
  readonly valid: boolean;
  readonly stateLabel: string;
  readonly detail: string;
  readonly blocked: boolean;
}

export interface FamilyGovernanceProposalViewModel {
  readonly canProposeNormal: boolean;
  readonly canProposeRestore: boolean;
  readonly primaryLabel: string;
  readonly restoreLabel: string;
  readonly disabledReason: string;
  readonly thresholds: readonly FamilyGovernanceThresholdViewModel[];
  readonly contract: {
    readonly createEndpoint: "/api/v1/families/{family_id}/votes";
    readonly requiresElder: true;
    readonly requiresOperationId: true;
    readonly requestFields: readonly ["operation_id", "vote_id", "decision_type", "target_character_id"];
  };
}

export interface FamilyGovernanceThresholdViewModel {
  readonly decisionType: FamilyGovernanceDecisionType;
  readonly label: string;
  readonly copy: string;
}

export interface FamilyGovernanceVoteViewModel {
  readonly voteId: string;
  readonly title: string;
  readonly decisionLabel: string;
  readonly state: FamilyGovernanceVoteState;
  readonly stateLabel: string;
  readonly terminal: boolean;
  readonly blocked: boolean;
  readonly progressText: string;
  readonly thresholdText: string;
  readonly currentElderCanVote: boolean;
  readonly yesLabel: string;
  readonly noLabel: string;
  readonly historyLabel: string;
  readonly contract: {
    readonly castEndpoint: "/api/v1/families/{family_id}/votes/{vote_id}/ballots";
    readonly requiresElder: true;
    readonly requiresOperationId: true;
    readonly requestFields: readonly ["operation_id", "choice"];
  };
}

export interface FamilyGovernanceFeedback {
  readonly kind: FamilyGovernanceFeedbackKind;
  readonly text: string;
  readonly animation: "none" | "governance-denied-pulse";
  readonly code: string | null;
}

export interface CastFamilyGovernanceBallotCommand {
  readonly client: FamilyGovernanceClient;
  readonly operationId: string;
  readonly familyId: string;
  readonly vote: FamilyGovernanceVoteDto;
  readonly currentCharacterId: string;
  readonly currentCharacterIsElder: boolean;
  readonly choice: FamilyGovernanceBallotChoice;
}

export type FamilyGovernanceCommandResult<TResponse> =
  | { readonly ok: true; readonly response: TResponse; readonly feedback: FamilyGovernanceFeedback }
  | { readonly ok: false; readonly feedback: FamilyGovernanceFeedback };

export const familyGovernanceCopy = {
  elderOnly: "Только старейшина семьи может создавать решения и голосовать.",
  councilValid: "Совет полон: 5 из 5 старейшин. Новые решения доступны.",
  councilBlocked: "Совет неполный. Новые решения заблокированы, пока пятого старейшину не восстановят единогласно.",
  normalThreshold: "Обычное решение: нужно 4 из 5 голосов старейшин.",
  removeMemberThreshold: "Исключение участника: нужно 3 из 5 голосов старейшин.",
  removeElderThreshold: "Исключение старейшины: нужно 4 из 5 голосов старейшин.",
  restoreThreshold: "Восстановление старейшины при неполном совете: единогласно среди действующих старейшин.",
  operationRequired: "operation_id обязателен для голоса старейшины.",
  noPrivateData: "UI показывает только семейные решения, роли и публичные имена; приватные данные, auth и точная геопозиция не отображаются."
} as const;

export function createFamilyGovernanceState(input: FamilyGovernanceInput): FamilyGovernanceState {
  const council = toCouncilViewModel(input.activeElderCharacterIds.length);
  const proposal = toProposalViewModel(input.currentCharacterIsElder, council, input.removedElders ?? []);
  const diagnostics = familyGovernanceDiagnostics(input, council);

  return {
    screen: "family-governance",
    title: `Управление: ${input.familyName}`,
    council,
    proposal,
    votes: input.votes.map((vote) => toVoteViewModel(vote, input.currentCharacterId, input.currentCharacterIsElder)),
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

export async function castFamilyGovernanceBallot(
  command: CastFamilyGovernanceBallotCommand
): Promise<FamilyGovernanceCommandResult<FamilyGovernanceVoteResponse>> {
  if (!command.operationId) {
    return { ok: false, feedback: deniedFeedback("OPERATION_ID_REQUIRED", familyGovernanceCopy.operationRequired) };
  }
  if (!command.currentCharacterIsElder) {
    return { ok: false, feedback: deniedFeedback("FAMILY_BALLOT_ACTOR_NOT_ACTIVE_ELDER", familyGovernanceCopy.elderOnly) };
  }
  if (command.vote.state !== "open") {
    return { ok: false, feedback: deniedFeedback("FAMILY_VOTE_NOT_OPEN", "Голос уже завершен или заблокирован.") };
  }
  if (!command.vote.eligible_elder_character_ids.includes(command.currentCharacterId)) {
    return { ok: false, feedback: deniedFeedback("FAMILY_BALLOT_ACTOR_NOT_ELIGIBLE", "Этот старейшина не входит в состав голосования.") };
  }
  if (command.vote.ballots.some((ballot) => ballot.elder_character_id === command.currentCharacterId)) {
    return { ok: false, feedback: deniedFeedback("FAMILY_BALLOT_ALREADY_CAST", "Ваш голос уже учтен.") };
  }

  try {
    const response = await command.client.castBallot(command.familyId, command.vote.vote_id, {
      operation_id: command.operationId,
      choice: command.choice
    });
    return { ok: true, response, feedback: sentFeedback("Голос старейшины отправлен.") };
  } catch (error) {
    const code = error instanceof FamilyGovernanceClientError ? error.code : "FAMILY_VOTE_NOT_OPEN";
    return { ok: false, feedback: deniedFeedback(code, deniedTextForErrorCode(code)) };
  }
}

export function renderFamilyGovernanceHtml(state: FamilyGovernanceState): string {
  const thresholds = state.proposal.thresholds.map((item) => `<li><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.copy)}</span></li>`).join("");
  const votes = state.votes.length > 0
    ? state.votes.map((vote) => `<article class="synaps-governance__vote" data-testid="governance-vote" data-state="${vote.state}" data-terminal="${vote.terminal}"><div><h3>${escapeHtml(vote.title)}</h3><p>${escapeHtml(vote.decisionLabel)} · ${escapeHtml(vote.stateLabel)}</p><small>${escapeHtml(vote.historyLabel)}</small></div><div class="synaps-governance__meter"><span>${escapeHtml(vote.progressText)}</span><strong>${escapeHtml(vote.thresholdText)}</strong></div><div class="synaps-governance__actions"><button${vote.currentElderCanVote ? "" : " disabled"}>${escapeHtml(vote.yesLabel)}</button><button${vote.currentElderCanVote ? "" : " disabled"}>${escapeHtml(vote.noLabel)}</button></div></article>`).join("")
    : `<p class="synaps-governance__muted">История решений пока пуста.</p>`;
  const feedback = state.feedback.kind === "idle" ? "" : `<p class="synaps-governance__feedback" data-testid="governance-feedback" data-animation="${state.feedback.animation}" data-code="${escapeHtml(state.feedback.code ?? "")}">${escapeHtml(state.feedback.text)}</p>`;

  return `<main class="synaps-governance synaps-governance--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}">
  <header class="synaps-governance__header"><span>Family governance</span><h1>${escapeHtml(state.title)}</h1><p>${escapeHtml(familyGovernanceCopy.noPrivateData)}</p></header>
  <section class="synaps-governance__council" data-testid="governance-council" data-blocked="${state.council.blocked}"><h2>${escapeHtml(state.council.stateLabel)}</h2><p>${escapeHtml(state.council.detail)}</p></section>
  <section class="synaps-governance__proposal" data-testid="governance-proposal"><h2>Новые решения</h2><p>${escapeHtml(state.proposal.disabledReason)}</p><button${state.proposal.canProposeNormal ? "" : " disabled"}>${escapeHtml(state.proposal.primaryLabel)}</button><button${state.proposal.canProposeRestore ? "" : " disabled"}>${escapeHtml(state.proposal.restoreLabel)}</button></section>
  <section class="synaps-governance__thresholds" data-testid="governance-thresholds"><h2>Пороги</h2><ul>${thresholds}</ul></section>
  <section class="synaps-governance__history" data-testid="governance-history"><h2>История решений</h2>${votes}</section>
  ${feedback}
</main>`;
}

export const familyGovernanceCss = `
.synaps-governance{min-height:100svh;box-sizing:border-box;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 20px);background:var(--tg-theme-bg-color,#f5f1e8);color:var(--tg-theme-text-color,#171511);font:500 15px/1.4 Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:grid;gap:16px}
.synaps-governance__header{display:grid;gap:6px}.synaps-governance__header span{color:var(--tg-theme-hint-color,#777068);font-size:12px;letter-spacing:.12em;text-transform:uppercase}.synaps-governance__header h1{margin:0;font-size:clamp(28px,8vw,40px);letter-spacing:-.045em;line-height:1}.synaps-governance__header p,.synaps-governance__muted{margin:0;color:var(--tg-theme-hint-color,#665f57)}
.synaps-governance__council,.synaps-governance__proposal,.synaps-governance__thresholds,.synaps-governance__history{border-top:1px solid rgba(23,21,17,.12);padding-top:14px}.synaps-governance h2,.synaps-governance h3{margin:0}.synaps-governance h2{font-size:16px}.synaps-governance h3{font-size:15px}.synaps-governance p{margin:7px 0 0;color:var(--tg-theme-hint-color,#665f57)}
.synaps-governance ul{margin:10px 0 0;padding:0;list-style:none;display:grid;gap:9px}.synaps-governance li{display:grid;gap:3px;padding:9px 0;border-top:1px solid rgba(23,21,17,.07)}.synaps-governance li:first-child{border-top:0}.synaps-governance li span,.synaps-governance small{color:var(--tg-theme-hint-color,#665f57)}
.synaps-governance__proposal{display:grid;grid-template-columns:1fr 1fr;gap:9px}.synaps-governance__proposal h2,.synaps-governance__proposal p{grid-column:1/-1}.synaps-governance button{min-height:42px;border:0;border-radius:999px;background:var(--tg-theme-button-color,#28231e);color:var(--tg-theme-button-text-color,#fff);font-weight:750;padding:0 14px}.synaps-governance button:disabled{opacity:.44}
.synaps-governance__vote{display:grid;gap:10px;padding:13px 0;border-top:1px solid rgba(23,21,17,.07)}.synaps-governance__vote:first-of-type{border-top:0}.synaps-governance__meter{display:flex;justify-content:space-between;gap:12px}.synaps-governance__actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.synaps-governance__feedback{margin:0;color:#9a5a12}.synaps-governance__feedback[data-animation="governance-denied-pulse"]{animation:synaps-governance-denied .2s ease-out both}
@keyframes synaps-governance-denied{from{transform:translateY(2px);opacity:.72}to{transform:translateY(0);opacity:1}}
`;

export function createSafeMockFamilyGovernanceClient(options: { readonly deniedCode?: string | null } = {}): FamilyGovernanceClient {
  return {
    castBallot: async (_familyId, _voteId, request) => {
      if (options.deniedCode) {
        throw new FamilyGovernanceClientError(options.deniedCode, deniedTextForErrorCode(options.deniedCode));
      }
      return {
        vote: {
          ...safeMockOpenNormalVote,
          ballots: [...safeMockOpenNormalVote.ballots, { elder_character_id: safeMockCurrentElderId, elder_nickname: "Вы", choice: request.choice, cast_at: "2026-04-29T10:00:00.000Z" }]
        },
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    }
  };
}

export class FamilyGovernanceClientError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyGovernanceClientError";
  }
}

export const safeMockFamilyGovernanceFamilyId = "00000000-0000-4000-8000-000000010001";
export const safeMockCurrentElderId = "00000000-0000-4000-8000-000000010101";
export const safeMockOtherElderIds = [
  "00000000-0000-4000-8000-000000010102",
  "00000000-0000-4000-8000-000000010103",
  "00000000-0000-4000-8000-000000010104",
  "00000000-0000-4000-8000-000000010105"
] as const;
export const safeMockFullCouncilIds = [safeMockCurrentElderId, ...safeMockOtherElderIds] as const;
export const safeMockIncompleteCouncilIds = [safeMockCurrentElderId, safeMockOtherElderIds[0], safeMockOtherElderIds[1], safeMockOtherElderIds[2]] as const;
export const safeMockRemovedElder = { character_id: safeMockOtherElderIds[3], nickname: "Пятый" } as const satisfies FamilyGovernanceRemovedElderDto;

export const safeMockOpenNormalVote = {
  vote_id: "00000000-0000-4000-8000-000000010201",
  family_id: safeMockFamilyGovernanceFamilyId,
  title: "Открыть вечернюю встречу",
  decision_type: "normal_decision",
  target_character_id: null,
  target_nickname: null,
  state: "open",
  threshold: 4,
  eligible_elder_character_ids: safeMockFullCouncilIds,
  ballots: [
    { elder_character_id: safeMockOtherElderIds[0], elder_nickname: "Лиса", choice: "yes", cast_at: "2026-04-29T09:00:00.000Z" },
    { elder_character_id: safeMockOtherElderIds[1], elder_nickname: "Мир", choice: "yes", cast_at: "2026-04-29T09:02:00.000Z" }
  ],
  created_at: "2026-04-29T08:30:00.000Z",
  resolved_at: null,
  blocked_reason: null,
  revision: "11"
} as const satisfies FamilyGovernanceVoteDto;

export const safeMockApprovedRemoveMemberVote = {
  ...safeMockOpenNormalVote,
  vote_id: "00000000-0000-4000-8000-000000010202",
  title: "Исключить участника",
  decision_type: "remove_member",
  target_character_id: "00000000-0000-4000-8000-000000010301",
  target_nickname: "Нарушитель",
  state: "approved",
  threshold: 3,
  ballots: safeMockFullCouncilIds.slice(0, 3).map((elder_character_id) => ({ elder_character_id, choice: "yes", cast_at: "2026-04-29T09:10:00.000Z" })),
  resolved_at: "2026-04-29T09:12:00.000Z",
  revision: "12"
} as const satisfies FamilyGovernanceVoteDto;

export const safeMockRejectedRemoveElderVote = {
  ...safeMockOpenNormalVote,
  vote_id: "00000000-0000-4000-8000-000000010203",
  title: "Исключить старейшину",
  decision_type: "remove_elder",
  target_character_id: safeMockOtherElderIds[3],
  target_nickname: "Пятый",
  state: "rejected",
  threshold: 4,
  ballots: [
    { elder_character_id: safeMockCurrentElderId, choice: "no", cast_at: "2026-04-29T09:20:00.000Z" },
    { elder_character_id: safeMockOtherElderIds[0], choice: "no", cast_at: "2026-04-29T09:21:00.000Z" }
  ],
  resolved_at: "2026-04-29T09:22:00.000Z",
  revision: "13"
} as const satisfies FamilyGovernanceVoteDto;

export const safeMockBlockedVote = {
  ...safeMockOpenNormalVote,
  vote_id: "00000000-0000-4000-8000-000000010204",
  title: "Решение при неполном совете",
  state: "blocked",
  eligible_elder_character_ids: safeMockIncompleteCouncilIds,
  ballots: [],
  resolved_at: "2026-04-29T09:30:00.000Z",
  blocked_reason: "FAMILY_COUNCIL_INVALID",
  revision: "14"
} as const satisfies FamilyGovernanceVoteDto;

const idleFeedback: FamilyGovernanceFeedback = { kind: "idle", text: "", animation: "none", code: null };

function toCouncilViewModel(activeCount: number): FamilyGovernanceCouncilViewModel {
  const valid = activeCount === familyGovernanceCouncilSize;
  return {
    activeCount,
    requiredCount: familyGovernanceCouncilSize,
    valid,
    stateLabel: valid ? "Совет 5/5" : `Совет ${activeCount}/5`,
    detail: valid ? familyGovernanceCopy.councilValid : familyGovernanceCopy.councilBlocked,
    blocked: !valid
  };
}

function toProposalViewModel(
  currentCharacterIsElder: boolean,
  council: FamilyGovernanceCouncilViewModel,
  removedElders: readonly FamilyGovernanceRemovedElderDto[]
): FamilyGovernanceProposalViewModel {
  const canProposeNormal = currentCharacterIsElder && council.valid;
  const canProposeRestore = currentCharacterIsElder && !council.valid && council.activeCount > 0 && removedElders.length > 0;
  return {
    canProposeNormal,
    canProposeRestore,
    primaryLabel: "Создать решение",
    restoreLabel: "Восстановить старейшину",
    disabledReason: proposalDisabledReason(currentCharacterIsElder, council, canProposeRestore),
    thresholds: thresholdViewModels(council.activeCount),
    contract: {
      createEndpoint: "/api/v1/families/{family_id}/votes",
      requiresElder: true,
      requiresOperationId: true,
      requestFields: ["operation_id", "vote_id", "decision_type", "target_character_id"]
    }
  };
}

function toVoteViewModel(vote: FamilyGovernanceVoteDto, currentCharacterId: string, currentCharacterIsElder: boolean): FamilyGovernanceVoteViewModel {
  const terminal = vote.state === "approved" || vote.state === "rejected" || vote.state === "blocked";
  const alreadyVoted = vote.ballots.some((ballot) => ballot.elder_character_id === currentCharacterId);
  const yesCount = vote.ballots.filter((ballot) => ballot.choice === "yes").length;
  return {
    voteId: vote.vote_id,
    title: vote.title,
    decisionLabel: decisionTypeLabel(vote),
    state: vote.state,
    stateLabel: voteStateLabel(vote),
    terminal,
    blocked: vote.state === "blocked",
    progressText: `${yesCount}/${vote.threshold} за`,
    thresholdText: thresholdCopy(vote.decision_type, vote.threshold, vote.eligible_elder_character_ids.length),
    currentElderCanVote: currentCharacterIsElder && vote.state === "open" && vote.eligible_elder_character_ids.includes(currentCharacterId) && !alreadyVoted,
    yesLabel: alreadyVoted ? "Голос учтен" : "За",
    noLabel: alreadyVoted ? "Недоступно" : "Против",
    historyLabel: vote.resolved_at ? `Решение зафиксировано: ${vote.resolved_at}` : `Создано: ${vote.created_at}`,
    contract: {
      castEndpoint: "/api/v1/families/{family_id}/votes/{vote_id}/ballots",
      requiresElder: true,
      requiresOperationId: true,
      requestFields: ["operation_id", "choice"]
    }
  };
}

function thresholdViewModels(activeElderCount: number): readonly FamilyGovernanceThresholdViewModel[] {
  return [
    { decisionType: "normal_decision", label: "4/5", copy: familyGovernanceCopy.normalThreshold },
    { decisionType: "remove_member", label: "3/5", copy: familyGovernanceCopy.removeMemberThreshold },
    { decisionType: "remove_elder", label: "4/5", copy: familyGovernanceCopy.removeElderThreshold },
    { decisionType: "restore_elder", label: `${activeElderCount}/${activeElderCount}`, copy: familyGovernanceCopy.restoreThreshold }
  ];
}

function thresholdCopy(decisionType: FamilyGovernanceDecisionType, threshold: number, eligibleCount: number): string {
  if (decisionType === "restore_elder") {
    return `${threshold}/${eligibleCount} единогласно`;
  }
  return `${threshold}/${familyGovernanceCouncilSize}`;
}

function proposalDisabledReason(currentCharacterIsElder: boolean, council: FamilyGovernanceCouncilViewModel, canProposeRestore: boolean): string {
  if (!currentCharacterIsElder) {
    return familyGovernanceCopy.elderOnly;
  }
  if (council.valid) {
    return "Старейшина может создать новое семейное решение.";
  }
  if (canProposeRestore) {
    return "Доступно только восстановление пятого старейшины единогласным решением.";
  }
  return familyGovernanceCopy.councilBlocked;
}

function decisionTypeLabel(vote: FamilyGovernanceVoteDto): string {
  const target = vote.target_nickname ? `: ${vote.target_nickname}` : "";
  if (vote.decision_type === "remove_member") {
    return `Исключение участника${target}`;
  }
  if (vote.decision_type === "remove_elder") {
    return `Исключение старейшины${target}`;
  }
  if (vote.decision_type === "restore_elder") {
    return `Восстановление старейшины${target}`;
  }
  return "Обычное решение";
}

function voteStateLabel(vote: FamilyGovernanceVoteDto): string {
  if (vote.state === "approved") {
    return "принято";
  }
  if (vote.state === "rejected") {
    return "отклонено";
  }
  if (vote.state === "blocked") {
    return vote.blocked_reason === "FAMILY_COUNCIL_INVALID" ? "заблокировано: неполный совет" : "заблокировано";
  }
  return "идет голосование";
}

function familyGovernanceDiagnostics(input: FamilyGovernanceInput, council: FamilyGovernanceCouncilViewModel): readonly string[] {
  const diagnostics: string[] = [];
  if (input.activeElderCharacterIds.length > familyGovernanceCouncilSize) {
    diagnostics.push("family-governance-council-overfilled");
  }
  if (input.votes.some((vote) => vote.decision_type !== "restore_elder" && vote.threshold > familyGovernanceCouncilSize)) {
    diagnostics.push("family-governance-threshold-contract-mismatch");
  }
  if (council.blocked && input.votes.some((vote) => vote.state === "open" && vote.decision_type !== "restore_elder")) {
    diagnostics.push("family-governance-open-normal-vote-with-incomplete-council");
  }
  return diagnostics;
}

function sentFeedback(text: string): FamilyGovernanceFeedback {
  return { kind: "sent", text, animation: "none", code: null };
}

function deniedFeedback(code: string, text: string): FamilyGovernanceFeedback {
  return { kind: "denied", text, animation: "governance-denied-pulse", code };
}

function deniedTextForErrorCode(code: string): string {
  if (code === "OPERATION_ID_REQUIRED") {
    return familyGovernanceCopy.operationRequired;
  }
  if (code === "FAMILY_BALLOT_ACTOR_NOT_ACTIVE_ELDER") {
    return familyGovernanceCopy.elderOnly;
  }
  if (code === "FAMILY_COUNCIL_INVALID") {
    return familyGovernanceCopy.councilBlocked;
  }
  if (code === "FAMILY_BALLOT_ALREADY_CAST") {
    return "Ваш голос уже учтен.";
  }
  return "Голосование недоступно. Обновите состояние семьи.";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

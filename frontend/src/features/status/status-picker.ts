export interface StatusPresetDto {
  readonly id: string;
  readonly text: string;
}

export interface StatusTopicDto {
  readonly id: string;
  readonly key: string;
  readonly title: string;
  readonly presets: readonly StatusPresetDto[];
}

export interface StatusTopicsResponse {
  readonly topics: readonly StatusTopicDto[];
}

export type SetCharacterStatusRequest =
  | {
      readonly operation_id: string;
      readonly status_type: "preset";
      readonly preset_id: string;
    }
  | {
      readonly operation_id: string;
      readonly status_type: "custom";
      readonly custom_text: string;
    };

export interface CharacterSocialStateResponse {
  readonly character_id: string;
  readonly current_status: {
    readonly type: "preset" | "custom";
    readonly topic_id: string | null;
    readonly preset_id: string | null;
    readonly text: string;
    readonly is_custom: boolean;
  };
  readonly custom_status_unlocked: boolean;
  readonly revision: string;
}

export interface StatusPickerClient {
  readonly fetchStatusTopics: () => Promise<StatusTopicsResponse>;
  readonly setCurrentStatus: (request: SetCharacterStatusRequest) => Promise<CharacterSocialStateResponse>;
}

export interface StatusPickerInput {
  readonly topics: StatusTopicsResponse;
  readonly currentStatus?: CharacterSocialStateResponse["current_status"] | null;
  readonly customStatusUnlocked: boolean;
  readonly selectedPresetId?: string | null;
  readonly customDraft?: string;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface StatusPickerState {
  readonly screen: "status-picker";
  readonly topics: readonly StatusTopicViewModel[];
  readonly selectedPresetId: string | null;
  readonly selectedStatusText: string;
  readonly canSavePreset: boolean;
  readonly customStatus: {
    readonly visible: true;
    readonly locked: boolean;
    readonly draft: string;
    readonly unlockText: string;
  };
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
    readonly bottomActionSafeArea: true;
  };
  readonly diagnostics: readonly string[];
}

export interface StatusTopicViewModel {
  readonly id: string;
  readonly key: string;
  readonly title: string;
  readonly presets: readonly StatusPresetViewModel[];
}

export interface StatusPresetViewModel {
  readonly id: string;
  readonly text: string;
  readonly selected: boolean;
}

export interface SelectStatusPresetCommand {
  readonly client: StatusPickerClient;
  readonly presetId: string;
  readonly operationId: string;
}

export const customStatusLockedText = "Свой статус откроется после вступления в семью или 7 друзей.";

export const safeMockStatusTopics = {
  topics: [
    topic("00000000-0000-4000-8000-000000003001", "school", "школа", "00000000-0000-4000-8000-000000003101"),
    topic("00000000-0000-4000-8000-000000003002", "students", "студенты", "00000000-0000-4000-8000-000000003102"),
    topic("00000000-0000-4000-8000-000000003003", "party", "тусовочка", "00000000-0000-4000-8000-000000003103"),
    topic("00000000-0000-4000-8000-000000003004", "hobbies", "увлечения", "00000000-0000-4000-8000-000000003104"),
    topic("00000000-0000-4000-8000-000000003005", "mutual_help", "взаимопомощь", "00000000-0000-4000-8000-000000003105"),
    topic("00000000-0000-4000-8000-000000003006", "philosophy", "философия", "00000000-0000-4000-8000-000000003106")
  ]
} as const satisfies StatusTopicsResponse;

export function createStatusPickerState(input: StatusPickerInput): StatusPickerState {
  const flattenedPresets = input.topics.topics.flatMap((currentTopic) => currentTopic.presets);
  const selectedPresetId = input.selectedPresetId
    ?? input.currentStatus?.preset_id
    ?? flattenedPresets[0]?.id
    ?? null;
  const selectedStatusText = selectedPresetId
    ? flattenedPresets.find((preset) => preset.id === selectedPresetId)?.text ?? ""
    : input.currentStatus?.text ?? "";

  return {
    screen: "status-picker",
    topics: input.topics.topics.map((currentTopic) => ({
      id: currentTopic.id,
      key: currentTopic.key,
      title: currentTopic.title,
      presets: currentTopic.presets.map((preset) => ({
        id: preset.id,
        text: preset.text,
        selected: preset.id === selectedPresetId
      }))
    })),
    selectedPresetId,
    selectedStatusText,
    canSavePreset: selectedPresetId !== null,
    customStatus: {
      visible: true,
      locked: !input.customStatusUnlocked,
      draft: input.customDraft?.trim() ?? "",
      unlockText: customStatusLockedText
    },
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480,
      bottomActionSafeArea: true
    },
    diagnostics: flattenedPresets.length === 0 ? ["status-topics-empty"] : []
  };
}

export async function loadStatusPickerState(
  client: StatusPickerClient,
  input: Omit<StatusPickerInput, "topics">
): Promise<StatusPickerState> {
  const topics = await client.fetchStatusTopics();
  return createStatusPickerState({ ...input, topics });
}

export async function selectStatusPreset(command: SelectStatusPresetCommand): Promise<CharacterSocialStateResponse> {
  return command.client.setCurrentStatus({
    operation_id: command.operationId,
    status_type: "preset",
    preset_id: command.presetId
  });
}

export function renderStatusPickerHtml(state: StatusPickerState): string {
  const topicGroups = state.topics.map((currentTopic) => {
    const presets = currentTopic.presets.map((preset) => {
      const selected = preset.selected ? "true" : "false";
      return `<button class="synaps-status__preset" data-testid="status-preset" data-preset-id="${escapeHtml(preset.id)}" aria-pressed="${selected}">${escapeHtml(preset.text)}</button>`;
    }).join("");
    return `<section class="synaps-status__topic" aria-label="${escapeHtml(currentTopic.title)}"><h2>${escapeHtml(currentTopic.title)}</h2><div class="synaps-status__presets">${presets}</div></section>`;
  }).join("");
  const disabled = state.customStatus.locked ? " disabled aria-disabled=\"true\"" : "";
  const diagnostics = state.diagnostics.length > 0
    ? `<aside class="synaps-status__diagnostics" data-testid="status-diagnostic">Status topics are unavailable</aside>`
    : "";

  return `<main class="synaps-status synaps-status--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}"><header class="synaps-status__summary"><span>Текущий статус</span><strong data-testid="selected-status-text">${escapeHtml(state.selectedStatusText || "Выберите статус")}</strong></header><section class="synaps-status__list" aria-label="Активные темы статуса">${topicGroups}</section><section class="synaps-status__custom" data-testid="custom-status-gate"><label for="custom-status">Свой статус</label><textarea id="custom-status" maxlength="64" placeholder="Написать свой статус"${disabled}>${escapeHtml(state.customStatus.draft)}</textarea><p>${escapeHtml(state.customStatus.unlockText)}</p></section>${diagnostics}<footer class="synaps-status__action"><button data-testid="save-status"${state.canSavePreset ? "" : " disabled"}>Сохранить статус</button></footer></main>`;
}

export const statusPickerCss = `
.synaps-status{min-height:100svh;background:#09110f;color:#f4f7f2;font:500 15px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 86px);box-sizing:border-box}
.synaps-status__summary{display:grid;gap:4px;margin-bottom:18px}.synaps-status__summary span{color:#93a49d;font-size:13px}.synaps-status__summary strong{font-size:26px;letter-spacing:-.03em}
.synaps-status__list{display:grid;gap:18px}.synaps-status__topic h2{font-size:13px;color:#93a49d;font-weight:650;margin:0 0 8px;text-transform:lowercase}.synaps-status__presets{display:flex;gap:8px;overflow:auto;padding-bottom:2px;scrollbar-width:none}.synaps-status__presets::-webkit-scrollbar{display:none}
.synaps-status__preset{min-height:44px;border:1px solid rgba(244,247,242,.16);border-radius:999px;background:rgba(244,247,242,.07);color:#f4f7f2;padding:0 14px;font:inherit;white-space:nowrap;touch-action:manipulation}.synaps-status__preset[aria-pressed="true"]{border-color:#9bd8b5;background:#9bd8b5;color:#07100d}
.synaps-status__custom{margin-top:22px;display:grid;gap:8px}.synaps-status__custom label{font-size:13px;color:#93a49d}.synaps-status__custom textarea{min-height:74px;resize:none;border:1px solid rgba(244,247,242,.14);border-radius:18px;background:rgba(244,247,242,.06);color:#f4f7f2;padding:12px;font:inherit}.synaps-status__custom textarea:disabled{color:#77857f;background:rgba(244,247,242,.035)}.synaps-status__custom p{margin:0;color:#b7c4bf;font-size:13px}
.synaps-status__diagnostics{margin-top:14px;color:#ffd98a}.synaps-status__action{position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(to top,#09110f 78%,rgba(9,17,15,0));box-sizing:border-box}.synaps-status__action button{width:100%;min-height:50px;border:0;border-radius:16px;background:#9bd8b5;color:#07100d;font:700 15px/1 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}.synaps-status__action button:disabled{background:#2b3833;color:#7e8d86}
`;

export function createSafeMockStatusPickerClient(options: {
  readonly characterId?: string;
  readonly customStatusUnlocked?: boolean;
  readonly revision?: string;
  readonly topics?: StatusTopicsResponse;
} = {}): StatusPickerClient {
  const topics = options.topics ?? safeMockStatusTopics;
  return {
    fetchStatusTopics: async () => topics,
    setCurrentStatus: async (request) => {
      if (request.status_type === "custom" && options.customStatusUnlocked !== true) {
        throw new StatusPickerClientError("CUSTOM_STATUS_LOCKED", customStatusLockedText);
      }
      const preset = request.status_type === "preset"
        ? topics.topics.flatMap((currentTopic) => currentTopic.presets.map((item) => ({ ...item, topicId: currentTopic.id }))).find((item) => item.id === request.preset_id)
        : null;
      if (request.status_type === "preset" && !preset) {
        throw new StatusPickerClientError("STATUS_PRESET_NOT_FOUND", "Status preset was not found.");
      }
      return {
        character_id: options.characterId ?? "mock-character",
        current_status: request.status_type === "preset"
          ? {
              type: "preset",
              topic_id: preset?.topicId ?? null,
              preset_id: request.preset_id,
              text: preset?.text ?? "",
              is_custom: false
            }
          : {
              type: "custom",
              topic_id: null,
              preset_id: null,
              text: request.custom_text.trim(),
              is_custom: true
            },
        custom_status_unlocked: options.customStatusUnlocked === true,
        revision: options.revision ?? "1"
      };
    }
  };
}

export class StatusPickerClientError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "StatusPickerClientError";
    this.code = code;
  }
}

function topic(id: string, key: string, title: string, presetId: string): StatusTopicDto {
  return { id, key, title, presets: [{ id: presetId, text: title }] };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export type StatusTopicKey = "school" | "students" | "party" | "hobbies" | "mutual_help" | "philosophy";

export interface StatusTopic {
  readonly id: string;
  readonly key: StatusTopicKey;
  readonly title: string;
  readonly sortOrder: number;
  readonly isActive: boolean;
}

export interface StatusPreset {
  readonly id: string;
  readonly topicId: string;
  readonly text: string;
  readonly sortOrder: number;
  readonly isActive: boolean;
}

export interface StatusTopicWithPresets extends StatusTopic {
  readonly presets: readonly StatusPreset[];
}

export type StatusSelectionErrorCode =
  | "STATUS_REQUIRED"
  | "STATUS_TOPIC_INACTIVE"
  | "STATUS_TOPIC_NOT_FOUND"
  | "STATUS_PRESET_NOT_FOUND"
  | "STATUS_PRESET_INACTIVE"
  | "CUSTOM_STATUS_LOCKED";

export class StatusSelectionDomainError extends Error {
  readonly code: StatusSelectionErrorCode;

  constructor(code: StatusSelectionErrorCode, message: string) {
    super(message);
    this.name = "StatusSelectionDomainError";
    this.code = code;
  }
}

export const mvpStatusTopics = [
  topic("00000000-0000-4000-8000-000000003001", "school", "школа", 10),
  topic("00000000-0000-4000-8000-000000003002", "students", "студенты", 20),
  topic("00000000-0000-4000-8000-000000003003", "party", "тусовочка", 30),
  topic("00000000-0000-4000-8000-000000003004", "hobbies", "увлечения", 40),
  topic("00000000-0000-4000-8000-000000003005", "mutual_help", "взаимопомощь", 50),
  topic("00000000-0000-4000-8000-000000003006", "philosophy", "философия", 60)
] as const satisfies readonly StatusTopic[];

export const mvpStatusPresets = [
  preset("00000000-0000-4000-8000-000000003101", mvpStatusTopics[0].id, "школа", 10),
  preset("00000000-0000-4000-8000-000000003102", mvpStatusTopics[1].id, "студенты", 10),
  preset("00000000-0000-4000-8000-000000003103", mvpStatusTopics[2].id, "тусовочка", 10),
  preset("00000000-0000-4000-8000-000000003104", mvpStatusTopics[3].id, "увлечения", 10),
  preset("00000000-0000-4000-8000-000000003105", mvpStatusTopics[4].id, "взаимопомощь", 10),
  preset("00000000-0000-4000-8000-000000003106", mvpStatusTopics[5].id, "философия", 10)
] as const satisfies readonly StatusPreset[];

export function listActiveStatusTopicsWithPresets(
  topics: readonly StatusTopic[] = mvpStatusTopics,
  presets: readonly StatusPreset[] = mvpStatusPresets
): readonly StatusTopicWithPresets[] {
  return topics
    .filter((currentTopic) => currentTopic.isActive)
    .sort(bySortOrder)
    .map((currentTopic) => ({
      ...currentTopic,
      presets: presets
        .filter((currentPreset) => currentPreset.topicId === currentTopic.id && currentPreset.isActive)
        .sort(bySortOrder)
    }));
}

export function assertStatusPresetSelectable(
  presetId: string,
  presets: readonly StatusPreset[] = mvpStatusPresets
): StatusPreset {
  const selected = presets.find((currentPreset) => currentPreset.id === presetId);
  if (!selected) {
    throw new StatusSelectionDomainError("STATUS_PRESET_NOT_FOUND", "Status preset was not found.");
  }
  if (!selected.isActive) {
    throw new StatusSelectionDomainError("STATUS_PRESET_INACTIVE", "Inactive status preset cannot be selected.");
  }
  return selected;
}

export function assertActiveStatusPresetSelection(
  presetId: string,
  topics: readonly StatusTopic[] = mvpStatusTopics,
  presets: readonly StatusPreset[] = mvpStatusPresets
): StatusPreset {
  const selected = assertStatusPresetSelectable(presetId, presets);
  const topic = topics.find((currentTopic) => currentTopic.id === selected.topicId);
  if (!topic) {
    throw new StatusSelectionDomainError("STATUS_TOPIC_NOT_FOUND", "Status preset topic was not found.");
  }
  if (!topic.isActive) {
    throw new StatusSelectionDomainError("STATUS_TOPIC_INACTIVE", "Inactive status topic cannot be selected.");
  }
  return selected;
}

function topic(id: string, key: StatusTopicKey, title: string, sortOrder: number): StatusTopic {
  return { id, key, title, sortOrder, isActive: true };
}

function preset(id: string, topicId: string, text: string, sortOrder: number): StatusPreset {
  return { id, topicId, text, sortOrder, isActive: true };
}

function bySortOrder(left: { readonly sortOrder: number }, right: { readonly sortOrder: number }): number {
  return left.sortOrder - right.sortOrder;
}

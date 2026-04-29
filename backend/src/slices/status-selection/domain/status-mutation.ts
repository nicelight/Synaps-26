import { StatusSelectionDomainError, type StatusPreset, type StatusTopic } from "./status-catalog.js";

export const customStatusFriendThreshold = 7;

export interface StatusEligibilityInput {
  readonly hasActiveFamilyMembership: boolean;
  readonly establishedFriendsCount: number;
}

export interface PresetStatusSelection {
  readonly kind: "preset";
  readonly preset: StatusPreset;
}

export interface CustomStatusSelection {
  readonly kind: "custom";
  readonly text: string;
}

export type CharacterStatusSelection = PresetStatusSelection | CustomStatusSelection;

export interface CharacterCurrentStatus {
  readonly type: "preset" | "custom";
  readonly topicId: string | null;
  readonly presetId: string | null;
  readonly text: string;
  readonly isCustom: boolean;
}

export function canUseCustomStatus(eligibility: StatusEligibilityInput): boolean {
  return eligibility.hasActiveFamilyMembership || eligibility.establishedFriendsCount >= customStatusFriendThreshold;
}

export function assertCustomStatusAllowed(eligibility: StatusEligibilityInput): void {
  if (!canUseCustomStatus(eligibility)) {
    throw new StatusSelectionDomainError(
      "CUSTOM_STATUS_LOCKED",
      "Custom status requires active family membership or at least 7 friends."
    );
  }
}

export function createPresetCurrentStatus(selection: PresetStatusSelection): CharacterCurrentStatus {
  return {
    type: "preset",
    topicId: selection.preset.topicId,
    presetId: selection.preset.id,
    text: selection.preset.text,
    isCustom: false
  };
}

export function createCustomCurrentStatus(text: string, eligibility: StatusEligibilityInput): CharacterCurrentStatus {
  const normalized = normalizeCustomStatusText(text);
  assertCustomStatusAllowed(eligibility);
  return {
    type: "custom",
    topicId: null,
    presetId: null,
    text: normalized,
    isCustom: true
  };
}

export function normalizeCustomStatusText(text: string): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (!normalized) {
    throw new StatusSelectionDomainError("STATUS_REQUIRED", "Status text is required.");
  }
  return normalized;
}

export function assertStatusCatalogSelectionMatchesActiveTopic(
  preset: StatusPreset,
  topics: readonly StatusTopic[]
): void {
  const topic = topics.find((currentTopic) => currentTopic.id === preset.topicId);
  if (!topic) {
    throw new StatusSelectionDomainError("STATUS_TOPIC_NOT_FOUND", "Status preset topic was not found.");
  }
  if (!topic.isActive) {
    throw new StatusSelectionDomainError("STATUS_TOPIC_INACTIVE", "Inactive status topic cannot be selected.");
  }
}

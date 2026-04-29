import {
  assertActiveStatusPresetSelection,
  assertStatusPresetSelectable,
  listActiveStatusTopicsWithPresets,
  mvpStatusPresets,
  mvpStatusTopics,
  type StatusPreset,
  type StatusTopic,
  type StatusTopicWithPresets
} from "../domain/status-catalog.js";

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

export interface SelectPresetStatusCommand {
  readonly presetId: string;
  readonly topics?: readonly StatusTopic[];
  readonly presets?: readonly StatusPreset[];
}

export interface SelectPresetStatusResult {
  readonly presetId: string;
  readonly topicId: string;
  readonly statusText: string;
}

export function getStatusTopicsResponse(
  topics: readonly StatusTopic[] = mvpStatusTopics,
  presets: readonly StatusPreset[] = mvpStatusPresets
): StatusTopicsResponse {
  return {
    topics: listActiveStatusTopicsWithPresets(topics, presets).map(toTopicDto)
  };
}

export function selectPresetStatus(command: SelectPresetStatusCommand): SelectPresetStatusResult {
  const selected = command.topics
    ? assertActiveStatusPresetSelection(command.presetId, command.topics, command.presets ?? mvpStatusPresets)
    : assertStatusPresetSelectable(command.presetId, command.presets ?? mvpStatusPresets);
  return {
    presetId: selected.id,
    topicId: selected.topicId,
    statusText: selected.text
  };
}

function toTopicDto(topic: StatusTopicWithPresets): StatusTopicDto {
  return {
    id: topic.id,
    key: topic.key,
    title: topic.title,
    presets: topic.presets.map((preset) => ({ id: preset.id, text: preset.text }))
  };
}

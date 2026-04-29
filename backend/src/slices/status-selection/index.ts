export {
  assertActiveStatusPresetSelection,
  assertStatusPresetSelectable,
  listActiveStatusTopicsWithPresets,
  mvpStatusPresets,
  mvpStatusTopics,
  StatusSelectionDomainError,
  type StatusPreset,
  type StatusSelectionErrorCode,
  type StatusTopic,
  type StatusTopicKey,
  type StatusTopicWithPresets
} from "./domain/status-catalog.js";

export {
  assertCustomStatusAllowed,
  canUseCustomStatus,
  createCustomCurrentStatus,
  createPresetCurrentStatus,
  customStatusFriendThreshold,
  normalizeCustomStatusText,
  type CharacterCurrentStatus,
  type CharacterStatusSelection,
  type CustomStatusSelection,
  type PresetStatusSelection,
  type StatusEligibilityInput
} from "./domain/status-mutation.js";

export {
  getStatusTopicsResponse,
  selectPresetStatus,
  type SelectPresetStatusCommand,
  type SelectPresetStatusResult,
  type StatusPresetDto,
  type StatusTopicDto,
  type StatusTopicsResponse
} from "./application/status-topics.js";

export {
  createInMemoryStatusMutationIdempotencyStore,
  setCharacterCurrentStatus,
  setCharacterStatusOperationType,
  statusMutationOperationKey,
  StatusMutationApplicationError,
  type AuthorizedStatusActor,
  type CharacterSocialStateResponse,
  type SetCharacterStatusCommand,
  type SetCharacterStatusRequest,
  type SetCharacterStatusResult,
  type StatusMutationErrorCode,
  type StatusMutationIdempotencyRecord,
  type StatusMutationIdempotencyStore
} from "./application/current-status-mutation.js";

export {
  assertCharacterStatusUpdatedPayload,
  canReceiveCharacterStatusUpdatedTopic,
  characterStatusUpdatedEventGroup,
  characterStatusUpdatedEventType,
  characterStatusUpdatedOwningSlice,
  characterStatusUpdatedPayloadContract,
  createCharacterStatusUpdatedOutboxDraft,
  type CharacterStatusUpdatedOutboxDraft,
  type CharacterStatusUpdatedTopicAuthorizationContext,
  type CreateCharacterStatusUpdatedOutboxDraftInput
} from "./application/status-updated-event.js";

export { buildStatusTopicsResponse, statusTopicsRoute } from "./presentation/status-topics.js";
export {
  characterStatusRoute,
  handleSetCharacterStatusRequest,
  type SetCharacterStatusHandlerResult,
  type SetCharacterStatusHttpRequest,
  type StatusErrorEnvelope
} from "./presentation/current-status.js";
export { statusSelectionSeedSql } from "./infrastructure/status-topic-seed.js";

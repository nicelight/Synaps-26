export {
  activeDistrictsMissingChats,
  assertActiveDistrictGeoZone,
  assertEveryActiveDistrictHasChat,
  createPersistentDistrictChat,
  DistrictChatDomainError,
  type DistrictChat,
  type DistrictChatDomainErrorCode,
  type DistrictChatGeoZoneKind,
  type DistrictChatGeoZoneState,
  type DistrictForChat
} from "./domain/district-chat.js";

export {
  createInMemoryDistrictChatRepository,
  type DistrictChatIdFactory,
  type DistrictChatRepository
} from "./infrastructure/district-chat-repository.js";

export {
  createDistrictAdminChatSearchRepository,
  createDistrictModerationContextMessagesAdapter,
  toAdminChatSearchDistrictMessageRecord,
  type DistrictOperationalMessageRecord
} from "./infrastructure/district-operational-access-adapter.js";

export {
  assertDistrictChatMessageSentPayload,
  canReceiveDistrictChatTopic,
  createDistrictMessageSentOutboxDraft,
  districtChatEventGroup,
  districtChatMessageSentPayloadContract,
  districtChatOwningSlice,
  type DistrictChatOutboxDraft
} from "./application/district-chat-events.js";

export {
  assertCanWriteDistrictChat,
  createInMemoryDistrictMessageIdempotencyStore,
  distanceToDistrictBoundaryMeters,
  districtMessageOperationKey,
  districtTextMessageMaxLength,
  isPointInsideDistrict,
  sendDistrictMessage,
  sendDistrictMessageOperationType,
  DistrictMessageCommandError,
  type AuthorizedDistrictChatActor,
  type DistrictChatMessage,
  type DistrictChatRecordForWrite,
  type DistrictMessageIdempotencyRecord,
  type DistrictMessageIdempotencyStore,
  type DistrictMessageType,
  type SendDistrictMessageCommand,
  type SendDistrictMessageRequest,
  type SendDistrictMessageResult
} from "./application/district-message-command.js";

export {
  districtMessagesRoute,
  handleSendDistrictMessageRequest,
  type DistrictMessageResponse,
  type SendDistrictMessageHandlerResult,
  type SendDistrictMessageHttpRequest
} from "./presentation/district-messages.js";

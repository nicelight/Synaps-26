export {
  canAuthorizeExactAction,
  decideLocationReport,
  distanceMeters,
  MapPresenceDomainError,
  type LocationDecision,
  type LocationDecisionPolicy,
  type LocationDecisionReason,
  type LocationPoint,
  type LocationReportInput,
  type LocationReportSource,
  type LocationSnapshot,
  type LocationState,
  type PreviousLocationSnapshot
} from "./domain/location-decision.js";

export {
  activeLocationIntervalOptions,
  createCharacterPresenceSettings,
  defaultCharacterPresenceSettings,
  PresenceSettingsDomainError,
  updateCharacterPresenceSettings,
  type ActiveLocationIntervalSeconds,
  type CharacterPresenceSettings,
  type CharacterPresenceSettingsInput
} from "./domain/presence-settings.js";

export {
  recordLocationReport,
  type RecordLocationReportCommand,
  type RecordLocationReportResult
} from "./application/record-location-report.js";

export {
  updatePresenceSettings,
  type UpdatePresenceSettingsCommand,
  type UpdatePresenceSettingsResult
} from "./application/update-presence-settings.js";

export {
  maxViewportCharacters,
  minDisplayPrecisionMeters,
  MapViewportQueryError,
  queryViewportCharacters,
  type AuthorizedMapViewerContext,
  type BeamInnerPointColor,
  type MapCharacterMarkerDto,
  type MapCharactersReadRepository,
  type MapCharactersResponse,
  type MapCharacterVisibilityHooks,
  type MapViewportBbox,
  type MapViewportQuery,
  type ViewportCharacterCandidate
} from "./application/viewport-character-query.js";

export {
  assertMapMarkerUpdatedPayload,
  canReceiveMapMarkerUpdatedTopic,
  createMapMarkerUpdatedOutboxDraft,
  mapMarkerUpdatedEventGroup,
  mapMarkerUpdatedEventType,
  mapMarkerUpdatedOwningSlice,
  mapMarkerUpdatedPayloadContract,
  type CreateMapMarkerUpdatedOutboxDraftInput,
  type MapMarkerUpdatedTopicAuthorizationContext,
  type MapMarkerVisibilityState
} from "./application/map-marker-updated-event.js";

export { createInMemoryMapCharactersReadRepository } from "./infrastructure/map-character-read-repository.js";

export {
  handleMapCharactersRequest,
  mapCharactersRoute,
  parseViewportQuery,
  type MapCharactersHandlerResult,
  type MapCharactersRequest
} from "./presentation/map-characters.js";

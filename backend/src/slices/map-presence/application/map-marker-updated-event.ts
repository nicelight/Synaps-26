import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { MapCharacterMarkerDto } from "./viewport-character-query.js";

export const mapMarkerUpdatedEventType = "map.marker_updated";
export const mapMarkerUpdatedEventGroup = "map.*";
export const mapMarkerUpdatedOwningSlice = "map-presence";

export const mapMarkerUpdatedPayloadContract: EventPayloadContract = {
  eventType: mapMarkerUpdatedEventType,
  owningSlice: mapMarkerUpdatedOwningSlice,
  eventGroup: mapMarkerUpdatedEventGroup,
  allowedPayloadFields: [
    "marker_id",
    "character_id",
    "display_location",
    "display_precision_meters",
    "beam",
    "status_preview",
    "visibility_state",
    "revision",
    "occurred_at"
  ],
  forbiddenPayloadFieldNames: [
    "verified_location",
    "verifiedLocation",
    "exact_coordinates",
    "exactCoordinates",
    "accuracyMeters",
    "accuracy_meters",
    "source",
    "location_proof",
    "locationProof",
    "anti_cheat_evidence",
    "antiCheatEvidence"
  ],
  topicKeyPattern: /^map:viewport:[A-Za-z0-9_-]+$/
} as const;

export type MapMarkerVisibilityState = "visible" | "hidden" | "invisible_authorized";

export interface CreateMapMarkerUpdatedOutboxDraftInput {
  readonly marker: MapCharacterMarkerDto;
  readonly viewportSubscriptionId: string;
  readonly occurredAt: Date;
  readonly visibilityState?: MapMarkerVisibilityState;
}

export interface MapMarkerUpdatedTopicAuthorizationContext {
  readonly subscriberCharacterId: string | null;
  readonly activeViewportSubscriptionIds: readonly string[];
}

export function createMapMarkerUpdatedOutboxDraft(input: CreateMapMarkerUpdatedOutboxDraftInput): OutboxEventDraft {
  const topicKey = mapViewportTopicKey(input.viewportSubscriptionId);
  const payload: OutboxEventPayload = {
    marker_id: input.marker.marker_id,
    character_id: input.marker.character_id,
    display_location: input.marker.display_location,
    display_precision_meters: input.marker.display_precision_meters,
    beam: input.marker.beam,
    status_preview: input.marker.status_preview,
    visibility_state: input.visibilityState ?? "visible",
    revision: input.marker.revision,
    occurred_at: input.occurredAt.toISOString()
  };
  const draft: OutboxEventDraft = {
    eventType: mapMarkerUpdatedEventType,
    owningSlice: mapMarkerUpdatedOwningSlice,
    eventGroup: mapMarkerUpdatedEventGroup,
    topicKey,
    payload,
    producerSource: "map-presence.application"
  };

  assertOutboxEventDraftMatchesContract(draft, mapMarkerUpdatedPayloadContract);
  return draft;
}

export function assertMapMarkerUpdatedPayload(payload: OutboxEventPayload): void {
  assertOutboxEventDraftMatchesContract({
    eventType: mapMarkerUpdatedEventType,
    owningSlice: mapMarkerUpdatedOwningSlice,
    eventGroup: mapMarkerUpdatedEventGroup,
    topicKey: mapViewportTopicKey("contract-check"),
    payload,
    producerSource: "map-presence.application"
  }, mapMarkerUpdatedPayloadContract);
}

export function canReceiveMapMarkerUpdatedTopic(
  topicKey: string,
  context: MapMarkerUpdatedTopicAuthorizationContext
): boolean {
  if (!context.subscriberCharacterId || !mapMarkerUpdatedPayloadContract.topicKeyPattern.test(topicKey)) {
    return false;
  }
  const subscriptionId = topicKey.slice("map:viewport:".length);
  return context.activeViewportSubscriptionIds.includes(subscriptionId);
}

function mapViewportTopicKey(subscriptionId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(subscriptionId)) {
    throw new OutboxEventContractError("MAP_VIEWPORT_SUBSCRIPTION_ID_INVALID", "Viewport subscription id must be opaque and URL-safe.");
  }
  return `map:viewport:${subscriptionId}`;
}

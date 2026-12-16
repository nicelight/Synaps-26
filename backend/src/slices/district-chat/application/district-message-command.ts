import { distanceMeters, type LocationSnapshot, type LocationState } from "../../map-presence/domain/location-decision.js";
import type { DistrictGeometry, GeoJsonPosition } from "../../geo-zones-and-spots/domain/geo-zone-validation.js";
import { createDistrictMessageSentOutboxDraft, type DistrictChatOutboxDraft } from "./district-chat-events.js";

export const sendDistrictMessageOperationType = "district-chat.send-message";
export const districtTextMessageMaxLength = 4096;

export type DistrictMessageType = "text";

export interface AuthorizedDistrictChatActor {
  readonly characterId: string;
  readonly locationState?: LocationState;
  readonly verifiedLocation?: LocationSnapshot | null;
  readonly canAuthorizeExactActions?: boolean;
}

export interface DistrictChatRecordForWrite {
  readonly districtId: string;
  readonly chatId: string;
  readonly state: "active" | "disabled";
  readonly geometry: DistrictGeometry;
  readonly revision?: bigint | number | null;
}

export interface SendDistrictMessageRequest {
  readonly operation_id: string;
  readonly message_id: string;
  readonly message_type: DistrictMessageType;
  readonly body: string;
}

export interface SendDistrictMessageCommand {
  readonly actor: AuthorizedDistrictChatActor | null;
  readonly district: DistrictChatRecordForWrite | null;
  readonly request: SendDistrictMessageRequest;
  readonly currentRevision?: bigint;
  readonly occurredAt: Date;
  readonly idempotencyStore?: DistrictMessageIdempotencyStore;
  readonly authorPublic?: {
    readonly nickname?: string | null;
  } | null;
}

export interface DistrictChatMessage {
  readonly districtId: string;
  readonly chatId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly authorPublic?: {
    readonly nickname?: string | null;
  } | null;
  readonly messageType: DistrictMessageType;
  readonly body: string;
  readonly createdAt: Date;
}

export interface SendDistrictMessageResult {
  readonly districtId: string;
  readonly chatId: string;
  readonly message: DistrictChatMessage;
  readonly outboxEventDraft: DistrictChatOutboxDraft;
  readonly revision: string;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface DistrictMessageIdempotencyRecord {
  readonly key: string;
  readonly requestHash: string;
  readonly result: SendDistrictMessageResult;
}

export interface DistrictMessageIdempotencyStore {
  get(key: string): DistrictMessageIdempotencyRecord | undefined;
  set(record: DistrictMessageIdempotencyRecord): void;
}

export class DistrictMessageCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "DistrictMessageCommandError";
  }
}

export function sendDistrictMessage(command: SendDistrictMessageCommand): SendDistrictMessageResult {
  assertValidDistrictMessageRequest(command.request);

  const actor = command.actor;
  const district = command.district;
  if (!actor?.characterId) {
    throw new DistrictMessageCommandError("DISTRICT_WRITE_FORBIDDEN", "District write access is not available.");
  }
  if (!district || district.state !== "active") {
    throw new DistrictMessageCommandError("DISTRICT_NOT_FOUND", "District chat is not available.");
  }

  const operationKey = districtMessageOperationKey(actor.characterId, command.request.operation_id);
  const requestHash = hashDistrictMessageRequest(district.districtId, command.request);
  const stored = command.idempotencyStore?.get(operationKey);
  if (stored) {
    if (stored.requestHash !== requestHash) {
      throw new DistrictMessageCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }

  assertCanWriteDistrictChat(actor, district);

  const message: DistrictChatMessage = {
    districtId: district.districtId,
    chatId: district.chatId,
    messageId: command.request.message_id,
    authorCharacterId: actor.characterId,
    authorPublic: command.authorPublic ?? null,
    messageType: command.request.message_type,
    body: command.request.body,
    createdAt: command.occurredAt
  };
  const revision = ((command.currentRevision ?? BigInt(district.revision ?? 0)) + 1n).toString();
  const outboxEventDraft = createDistrictMessageSentOutboxDraft({
    message,
    authorPublic: command.authorPublic ?? null,
    revision,
    occurredAt: command.occurredAt
  });
  const result: SendDistrictMessageResult = {
    districtId: district.districtId,
    chatId: district.chatId,
    message,
    outboxEventDraft,
    revision,
    idempotency: {
      key: operationKey,
      operationType: sendDistrictMessageOperationType,
      operationId: command.request.operation_id,
      requestHash,
      replayed: false
    }
  };

  command.idempotencyStore?.set({ key: operationKey, requestHash, result });
  return result;
}

export function assertCanWriteDistrictChat(
  actor: AuthorizedDistrictChatActor | null,
  district: DistrictChatRecordForWrite | null
): void {
  if (!actor?.characterId) {
    throw new DistrictMessageCommandError("DISTRICT_ACTOR_REQUIRED", "Authorized character actor is required.");
  }
  if (!district || district.state !== "active") {
    throw new DistrictMessageCommandError("DISTRICT_NOT_FOUND", "District chat is not available.");
  }
  const location = cleanVerifiedLocationOrThrow(actor);
  if (!isPointInsideDistrict(location.point, district.geometry)) {
    throw new DistrictMessageCommandError("LOCATION_NOT_IN_DISTRICT", "Verified location is outside this district.");
  }
  if (distanceToDistrictBoundaryMeters(location.point, district.geometry) < location.accuracyMeters) {
    throw new DistrictMessageCommandError("LOCATION_ACCURACY_LOW", "Verified location accuracy is too low near district boundary.");
  }
}

export function createInMemoryDistrictMessageIdempotencyStore(): DistrictMessageIdempotencyStore {
  const records = new Map<string, DistrictMessageIdempotencyRecord>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function districtMessageOperationKey(characterId: string, operationId: string): string {
  return `${characterId}:${sendDistrictMessageOperationType}:${operationId}`;
}

export function isPointInsideDistrict(point: { readonly latitude: number; readonly longitude: number }, geometry: DistrictGeometry): boolean {
  if (geometry.shapeType === "polygon") {
    return isPointInsidePolygon(point, geometry.coordinates);
  }
  return geometry.coordinates.some((polygon) => isPointInsidePolygon(point, polygon));
}

export function distanceToDistrictBoundaryMeters(
  point: { readonly latitude: number; readonly longitude: number },
  geometry: DistrictGeometry
): number {
  const polygons = geometry.shapeType === "polygon" ? [geometry.coordinates] : geometry.coordinates;
  let minimum = Number.POSITIVE_INFINITY;
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (let index = 0; index < ring.length - 1; index += 1) {
        minimum = Math.min(minimum, distanceToSegmentMeters(point, ring[index], ring[index + 1]));
      }
    }
  }
  return minimum;
}

function cleanVerifiedLocationOrThrow(actor: AuthorizedDistrictChatActor): LocationSnapshot {
  if (actor.locationState === "stale") {
    throw new DistrictMessageCommandError("LOCATION_STALE", "Verified location is stale.");
  }
  if (actor.locationState === "suspicious") {
    throw new DistrictMessageCommandError("LOCATION_SUSPICIOUS", "Verified location is suspicious.");
  }
  if (actor.locationState === "denied") {
    throw new DistrictMessageCommandError("DISTRICT_WRITE_FORBIDDEN", "Location permission is required for district write access.");
  }
  if (actor.locationState !== "clean" || actor.canAuthorizeExactActions !== true || !actor.verifiedLocation) {
    throw new DistrictMessageCommandError("DISTRICT_WRITE_FORBIDDEN", "Clean verified location is required for district write access.");
  }
  assertLocationSnapshot(actor.verifiedLocation);
  return actor.verifiedLocation;
}

function assertValidDistrictMessageRequest(request: SendDistrictMessageRequest): void {
  if (!request.operation_id) {
    throw new DistrictMessageCommandError("OPERATION_ID_REQUIRED", "operation_id is required for district message send.");
  }
  if (!request.message_id) {
    throw new DistrictMessageCommandError("DISTRICT_MESSAGE_ID_REQUIRED", "message_id is required for district message send.");
  }
  if (request.message_type !== "text") {
    throw new DistrictMessageCommandError("DISTRICT_MESSAGE_TYPE_INVALID", "District chat supports text messages in MVP.");
  }
  if (request.body.trim() === "") {
    throw new DistrictMessageCommandError("DISTRICT_MESSAGE_BODY_REQUIRED", "District message body is required.");
  }
  if (request.body.length > districtTextMessageMaxLength) {
    throw new DistrictMessageCommandError("DISTRICT_MESSAGE_TOO_LONG", "District message body is too long.");
  }
}

function isPointInsidePolygon(
  point: { readonly latitude: number; readonly longitude: number },
  polygon: readonly (readonly GeoJsonPosition[])[]
): boolean {
  const [outerRing, ...holes] = polygon;
  if (!outerRing || !isPointInRing(point, outerRing)) {
    return false;
  }
  return !holes.some((hole) => isPointInRing(point, hole));
}

function isPointInRing(point: { readonly latitude: number; readonly longitude: number }, ring: readonly GeoJsonPosition[]): boolean {
  let inside = false;
  const x = point.longitude;
  const y = point.latitude;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const currentPoint = ring[index];
    const previousPoint = ring[previous];
    if (isPointOnSegment(point, previousPoint, currentPoint)) {
      return true;
    }
    const currentY = currentPoint[1];
    const previousY = previousPoint[1];
    const crosses = currentY > y !== previousY > y;
    if (crosses) {
      const intersectX = ((previousPoint[0] - currentPoint[0]) * (y - currentY)) / (previousY - currentY) + currentPoint[0];
      if (x < intersectX) {
        inside = !inside;
      }
    }
  }
  return inside;
}

function distanceToSegmentMeters(
  point: { readonly latitude: number; readonly longitude: number },
  start: GeoJsonPosition,
  end: GeoJsonPosition
): number {
  const origin = { latitude: point.latitude, longitude: point.longitude };
  const startMeters = toLocalMeters(start, origin);
  const endMeters = toLocalMeters(end, origin);
  const dx = endMeters.x - startMeters.x;
  const dy = endMeters.y - startMeters.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) {
    return distanceMeters(point, { latitude: start[1], longitude: start[0] });
  }
  const t = Math.max(0, Math.min(1, -((startMeters.x * dx + startMeters.y * dy) / lengthSquared)));
  const projected = {
    x: startMeters.x + t * dx,
    y: startMeters.y + t * dy
  };
  return Math.hypot(projected.x, projected.y);
}

function toLocalMeters(position: GeoJsonPosition, origin: { readonly latitude: number; readonly longitude: number }): { readonly x: number; readonly y: number } {
  const earthRadiusMeters = 6_371_000;
  const latitude = toRadians(origin.latitude);
  return {
    x: toRadians(position[0] - origin.longitude) * Math.cos(latitude) * earthRadiusMeters,
    y: toRadians(position[1] - origin.latitude) * earthRadiusMeters
  };
}

function isPointOnSegment(
  point: { readonly latitude: number; readonly longitude: number },
  start: GeoJsonPosition,
  end: GeoJsonPosition
): boolean {
  return distanceToSegmentMeters(point, start, end) < 0.001;
}

function assertLocationSnapshot(snapshot: LocationSnapshot): void {
  if (!Number.isFinite(snapshot.capturedAt.getTime())) {
    throw new DistrictMessageCommandError("LOCATION_TIMESTAMP_INVALID", "Verified location timestamp must be valid.");
  }
  if (!Number.isFinite(snapshot.accuracyMeters) || snapshot.accuracyMeters < 0) {
    throw new DistrictMessageCommandError("LOCATION_ACCURACY_INVALID", "Verified location accuracy must be a non-negative number.");
  }
}

function hashDistrictMessageRequest(districtId: string, request: SendDistrictMessageRequest): string {
  return JSON.stringify({ districtId, request });
}

function markReplayed(result: SendDistrictMessageResult): SendDistrictMessageResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}

function toRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}

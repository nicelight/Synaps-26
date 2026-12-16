import {
  extractSessionIdFromCookieHeader,
  verifyAuthSession,
  type AuthSession,
  type AuthSessionStore
} from "../auth/index.js";
import {
  assertForbiddenFieldsAbsent,
  assertOutboxEventDraftMatchesContract,
  assertPayloadAllowlist,
  type EventPayloadContract,
  type EventPayloadContractRegistry,
  type OutboxEventRecord,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../outbox/index.js";

export const realtimeSseRoute = {
  method: "GET",
  path: "/api/v1/realtime/sse",
  auth: "character-session",
  operationId: false,
  response: "text/event-stream"
} as const;

export const realtimeMapViewportRoute = {
  method: "POST",
  path: "/api/v1/realtime/map-viewport",
  auth: "character-session",
  operationId: false
} as const;

export interface SseEventEnvelope {
  readonly event_id: string;
  readonly event_type: string;
  readonly topic_key: string;
  readonly payload: OutboxEventPayload;
  readonly created_at: string;
  readonly revision?: number;
}

export interface RealtimeStoredEvent {
  readonly eventId: string;
  readonly eventType: string;
  readonly eventGroup: string;
  readonly topicKey: string;
  readonly payload: OutboxEventPayload;
  readonly occurredAt: Date;
  readonly revision?: number;
  readonly allowedPayloadFields: readonly string[];
  readonly forbiddenPayloadFieldNames?: readonly string[];
}

export interface RealtimeEventStore {
  append(event: RealtimeStoredEvent): void;
  listAfter(cursor: string | null): readonly RealtimeStoredEvent[];
  oldestEvent(): RealtimeStoredEvent | null;
  has(cursor: string): boolean;
}

export interface RealtimePublisher {
  publish(input: PublishRealtimeEventInput): RealtimeStoredEvent;
}

export interface RealtimeOutboxEventStore {
  listPending(limit?: number): readonly OutboxEventRecord[];
  markPublished(id: string, publishedAt: Date): OutboxEventRecord;
  markFailed(id: string, failureReason: string): OutboxEventRecord;
}

export interface PublishRealtimeEventInput {
  readonly draft: OutboxEventDraft;
  readonly contract: EventPayloadContract;
  readonly eventId: string;
  readonly occurredAt?: Date;
  readonly revision?: number;
}

export interface PublishPendingOutboxToRealtimeResult {
  readonly published: readonly RealtimeStoredEvent[];
  readonly failed: readonly { readonly outboxEventId: string; readonly reason: string }[];
}

export interface RealtimeMapViewportBbox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface RealtimeMapViewportSubscription {
  readonly subscriptionId: string;
  readonly sessionId: string;
  readonly characterId: string;
  readonly bbox: RealtimeMapViewportBbox;
  readonly zoom: number;
  readonly updatedAt: Date;
}

export interface RealtimeMapViewportSubscriptionStore {
  replaceForCharacter(characterId: string, subscription: RealtimeMapViewportSubscription): void;
  listActiveSubscriptionIds(characterId: string): readonly string[];
  getForCharacter(characterId: string): RealtimeMapViewportSubscription | null;
  getBySubscriptionId(subscriptionId: string): RealtimeMapViewportSubscription | null;
  isActiveSubscriptionForSubscriber(subscriptionId: string, subscriber: RealtimeCharacterSession): boolean;
}

export interface RealtimeCharacterSession {
  readonly session: AuthSession;
  readonly characterId: string;
}

export interface RealtimeTopicAuthorizationContext {
  readonly subscriber: RealtimeCharacterSession;
  readonly event: RealtimeStoredEvent;
  readonly now: Date;
}

export type RealtimeTopicAuthorizer = (context: RealtimeTopicAuthorizationContext) => boolean;

export interface RealtimeMapViewportRequestBody {
  readonly viewport: {
    readonly bbox: RealtimeMapViewportBbox;
    readonly zoom: number;
  };
}

export interface HandleRealtimeSseRequest {
  readonly headers: Record<string, string | readonly string[] | undefined>;
  readonly query?: { readonly cursor?: string | null };
  readonly dependencies: {
    readonly sessions: AuthSessionStore;
    readonly events: RealtimeEventStore;
    readonly resolveCharacterId: (session: AuthSession) => string | null;
    readonly authorizeTopic?: RealtimeTopicAuthorizer;
    readonly now?: Date;
  };
  readonly traceId?: string;
}

export interface HandleRealtimeMapViewportRequest {
  readonly headers: Record<string, string | readonly string[] | undefined>;
  readonly body: RealtimeMapViewportRequestBody;
  readonly dependencies: {
    readonly sessions: AuthSessionStore;
    readonly viewportSubscriptions: RealtimeMapViewportSubscriptionStore;
    readonly resolveCharacterId: (session: AuthSession) => string | null;
    readonly now?: Date;
  };
  readonly traceId?: string;
}

export type RealtimeSseHandlerResult =
  | { readonly status: 200; readonly headers: { readonly "content-type": "text/event-stream"; readonly "cache-control": "no-cache" }; readonly body: string; readonly events: readonly SseEventEnvelope[] }
  | { readonly status: 401; readonly body: RealtimeErrorEnvelope };

export type RealtimeMapViewportHandlerResult =
  | { readonly status: 200; readonly body: RealtimeMapViewportResponse }
  | { readonly status: 400; readonly body: RealtimeValidationErrorEnvelope }
  | { readonly status: 401; readonly body: RealtimeErrorEnvelope };

export interface RealtimeMapViewportResponse {
  readonly subscription_id: string;
  readonly topic_key: string;
  readonly resync_required: true;
}

export interface RealtimeErrorEnvelope {
  readonly error: {
    readonly code: "SSE_AUTH_REQUIRED";
    readonly message: string;
    readonly details: Record<string, never>;
  };
  readonly trace_id: string;
}

export interface RealtimeValidationErrorEnvelope {
  readonly error: {
    readonly code: "REALTIME_VIEWPORT_INVALID";
    readonly message: string;
    readonly details: {
      readonly reason: string;
    };
  };
  readonly trace_id: string;
}

export class RealtimeMapViewportError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "RealtimeMapViewportError";
  }
}

export function createInMemoryRealtimeEventStore(initialEvents: readonly RealtimeStoredEvent[] = []): RealtimeEventStore {
  const events = [...initialEvents].sort(compareEvents);
  return {
    append: (event) => {
      events.push(event);
      events.sort(compareEvents);
    },
    listAfter: (cursor) => {
      if (!cursor) {
        return [...events];
      }
      const index = events.findIndex((event) => event.eventId === cursor);
      return index === -1 ? [] : events.slice(index + 1);
    },
    oldestEvent: () => events[0] ?? null,
    has: (cursor) => events.some((event) => event.eventId === cursor)
  };
}

export function createRealtimePublisher(input: {
  readonly events: RealtimeEventStore;
  readonly now?: () => Date;
}): RealtimePublisher {
  return {
    publish: (eventInput) => {
      assertOutboxEventDraftMatchesContract(eventInput.draft, eventInput.contract);
      const event: RealtimeStoredEvent = {
        eventId: eventInput.eventId,
        eventType: eventInput.draft.eventType,
        eventGroup: eventInput.draft.eventGroup,
        topicKey: eventInput.draft.topicKey,
        payload: eventInput.draft.payload,
        occurredAt: eventInput.occurredAt ?? input.now?.() ?? new Date(),
        ...(eventInput.revision === undefined ? {} : { revision: eventInput.revision }),
        allowedPayloadFields: eventInput.contract.allowedPayloadFields,
        forbiddenPayloadFieldNames: eventInput.contract.forbiddenPayloadFieldNames
      };
      input.events.append(event);
      return event;
    }
  };
}

export function publishPendingOutboxEventsToRealtime(input: {
  readonly outboxEvents: RealtimeOutboxEventStore;
  readonly realtimePublisher: RealtimePublisher;
  readonly contracts: EventPayloadContractRegistry;
  readonly limit?: number;
  readonly now?: Date;
}): PublishPendingOutboxToRealtimeResult {
  const published: RealtimeStoredEvent[] = [];
  const failed: { readonly outboxEventId: string; readonly reason: string }[] = [];
  const publishedAt = input.now ?? new Date();

  for (const record of input.outboxEvents.listPending(input.limit)) {
    const contract = input.contracts.resolve(record.draft.eventType);
    if (!contract) {
      input.outboxEvents.markFailed(record.id, "EVENT_PAYLOAD_CONTRACT_MISSING");
      failed.push({ outboxEventId: record.id, reason: "EVENT_PAYLOAD_CONTRACT_MISSING" });
      continue;
    }

    try {
      const event = input.realtimePublisher.publish({
        draft: record.draft,
        contract,
        eventId: record.id,
        occurredAt: record.createdAt,
        revision: revisionFromPayload(record.draft.payload)
      });
      input.outboxEvents.markPublished(record.id, publishedAt);
      published.push(event);
    } catch (error) {
      const reason = error instanceof Error && "code" in error && typeof error.code === "string"
        ? error.code
        : "REALTIME_OUTBOX_PUBLISH_FAILED";
      input.outboxEvents.markFailed(record.id, reason);
      failed.push({ outboxEventId: record.id, reason });
    }
  }

  return { published, failed };
}

export function createInMemoryRealtimeMapViewportSubscriptionStore(
  initialSubscriptions: readonly RealtimeMapViewportSubscription[] = []
): RealtimeMapViewportSubscriptionStore {
  const subscriptionsByCharacterId = new Map<string, RealtimeMapViewportSubscription>();
  const subscriptionsById = new Map<string, RealtimeMapViewportSubscription>();
  for (const subscription of initialSubscriptions) {
    subscriptionsByCharacterId.set(subscription.characterId, subscription);
    subscriptionsById.set(subscription.subscriptionId, subscription);
  }
  return {
    replaceForCharacter: (characterId, subscription) => {
      const previous = subscriptionsByCharacterId.get(characterId);
      if (previous) {
        subscriptionsById.delete(previous.subscriptionId);
      }
      subscriptionsByCharacterId.set(characterId, subscription);
      subscriptionsById.set(subscription.subscriptionId, subscription);
    },
    listActiveSubscriptionIds: (characterId) => {
      const subscription = subscriptionsByCharacterId.get(characterId);
      return subscription ? [subscription.subscriptionId] : [];
    },
    getForCharacter: (characterId) => subscriptionsByCharacterId.get(characterId) ?? null,
    getBySubscriptionId: (subscriptionId) => subscriptionsById.get(subscriptionId) ?? null,
    isActiveSubscriptionForSubscriber: (subscriptionId, subscriber) => {
      const subscription = subscriptionsById.get(subscriptionId);
      return subscription?.characterId === subscriber.characterId && subscription.sessionId === subscriber.session.sessionId;
    }
  };
}

export function handleRealtimeSseRequest(request: HandleRealtimeSseRequest): RealtimeSseHandlerResult {
  const now = request.dependencies.now ?? new Date();
  const session = verifyAuthSession(
    request.dependencies.sessions,
    extractSessionIdFromCookieHeader(getHeader(request.headers, "cookie")),
    now
  );
  const characterId = session ? request.dependencies.resolveCharacterId(session) : null;
  if (!session || !characterId) {
    return realtimeAuthRequired(request.traceId);
  }

  const cursor = request.query?.cursor ?? getHeaderAsString(request.headers, "last-event-id");
  const subscriber: RealtimeCharacterSession = { session, characterId };
  const envelopes = shouldRequireResync(request.dependencies.events, cursor)
    ? [createResyncRequiredEnvelope(now)]
    : request.dependencies.events
      .listAfter(cursor ?? null)
      .filter((event) => isRealtimeTopicAuthorized({ subscriber, event, now }, request.dependencies.authorizeTopic))
      .map(toSafeSseEventEnvelope);

  return {
    status: 200,
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache" },
    body: serializeSseEventStream(envelopes),
    events: envelopes
  };
}

export function handleRealtimeMapViewportRequest(request: HandleRealtimeMapViewportRequest): RealtimeMapViewportHandlerResult {
  const now = request.dependencies.now ?? new Date();
  const session = verifyAuthSession(
    request.dependencies.sessions,
    extractSessionIdFromCookieHeader(getHeader(request.headers, "cookie")),
    now
  );
  const characterId = session ? request.dependencies.resolveCharacterId(session) : null;
  if (!session || !characterId) {
    return realtimeAuthRequired(request.traceId);
  }

  try {
    assertMapViewportRequestBody(request.body);
  } catch (error) {
    if (error instanceof RealtimeMapViewportError) {
      return realtimeViewportInvalid(error.code, request.traceId);
    }
    throw error;
  }

  const subscription: RealtimeMapViewportSubscription = {
    subscriptionId: createOpaqueViewportSubscriptionId(request.dependencies.viewportSubscriptions),
    sessionId: session.sessionId,
    characterId,
    bbox: request.body.viewport.bbox,
    zoom: request.body.viewport.zoom,
    updatedAt: now
  };
  request.dependencies.viewportSubscriptions.replaceForCharacter(characterId, subscription);

  return {
    status: 200,
    body: {
      subscription_id: subscription.subscriptionId,
      topic_key: mapViewportTopicKey(subscription.subscriptionId),
      resync_required: true
    }
  };
}

export function createRealtimeTopicAuthorizer(input: {
  readonly viewportSubscriptions?: RealtimeMapViewportSubscriptionStore;
  readonly authorizeTopic?: RealtimeTopicAuthorizer;
}): RealtimeTopicAuthorizer {
  return (context) => {
    if (input.viewportSubscriptions && canReceiveRealtimeMapViewportTopic(context.event.topicKey, {
      subscriber: context.subscriber,
      viewportSubscriptions: input.viewportSubscriptions
    })) {
      return true;
    }
    return input.authorizeTopic?.(context) ?? false;
  };
}

export function isRealtimeTopicAuthorized(
  context: RealtimeTopicAuthorizationContext,
  authorizeTopic?: RealtimeTopicAuthorizer
): boolean {
  if (context.event.topicKey === `character:${context.subscriber.characterId}:self`) {
    return true;
  }
  return authorizeTopic?.(context) ?? false;
}

export function canReceiveRealtimeMapViewportTopic(topicKey: string, context: {
  readonly subscriber: RealtimeCharacterSession | null;
  readonly viewportSubscriptions: RealtimeMapViewportSubscriptionStore;
}): boolean {
  if (!context.subscriber || !/^map:viewport:[A-Za-z0-9_-]+$/.test(topicKey)) {
    return false;
  }
  const subscriptionId = topicKey.slice("map:viewport:".length);
  return context.viewportSubscriptions.isActiveSubscriptionForSubscriber(subscriptionId, context.subscriber);
}

export function toSafeSseEventEnvelope(event: RealtimeStoredEvent): SseEventEnvelope {
  assertPayloadAllowlist(event.payload, event.allowedPayloadFields);
  assertForbiddenFieldsAbsent(event.payload, event.forbiddenPayloadFieldNames ?? []);
  return {
    event_id: event.eventId,
    event_type: event.eventType,
    topic_key: event.topicKey,
    payload: event.payload,
    created_at: event.occurredAt.toISOString(),
    ...(event.revision === undefined ? {} : { revision: event.revision })
  };
}

export function serializeSseEventStream(events: readonly SseEventEnvelope[]): string {
  return events.map((event) => `id: ${event.event_id}\nevent: ${event.event_type}\ndata: ${JSON.stringify(event)}\n\n`).join("");
}

function shouldRequireResync(events: RealtimeEventStore, cursor: string | null | undefined): boolean {
  if (!cursor) {
    return false;
  }
  return !events.has(cursor) && events.oldestEvent() !== null;
}

function createResyncRequiredEnvelope(now: Date): SseEventEnvelope {
  return {
    event_id: `resync-required-${now.getTime()}`,
    event_type: "realtime.resync_required",
    topic_key: "character:self",
    payload: { reason: "cursor_expired", code: "SSE_CURSOR_EXPIRED" },
    created_at: now.toISOString()
  };
}

function revisionFromPayload(payload: OutboxEventPayload): number | undefined {
  const revision = payload.revision;
  if (typeof revision === "number" && Number.isSafeInteger(revision)) {
    return revision;
  }
  if (typeof revision === "string" && /^\d+$/.test(revision)) {
    const numericRevision = Number(revision);
    return Number.isSafeInteger(numericRevision) ? numericRevision : undefined;
  }
  return undefined;
}

function assertMapViewportRequestBody(body: RealtimeMapViewportRequestBody): void {
  if (!body) {
    throw new RealtimeMapViewportError("REALTIME_VIEWPORT_BODY_INVALID", "Viewport request body is required.");
  }
  const bbox = body.viewport?.bbox;
  if (!bbox) {
    throw new RealtimeMapViewportError("REALTIME_VIEWPORT_BBOX_INVALID", "Viewport bbox is required.");
  }
  if (!Number.isFinite(body.viewport.zoom) || body.viewport.zoom < 0) {
    throw new RealtimeMapViewportError("REALTIME_VIEWPORT_ZOOM_INVALID", "Viewport zoom must be a non-negative number.");
  }
  for (const value of [bbox.west, bbox.south, bbox.east, bbox.north]) {
    if (!Number.isFinite(value)) {
      throw new RealtimeMapViewportError("REALTIME_VIEWPORT_BBOX_INVALID", "Viewport bbox coordinates must be finite numbers.");
    }
  }
  if (bbox.west < -180 || bbox.east > 180 || bbox.west >= bbox.east || bbox.south < -90 || bbox.north > 90 || bbox.south >= bbox.north) {
    throw new RealtimeMapViewportError("REALTIME_VIEWPORT_BBOX_INVALID", "Viewport bbox must be inside valid latitude and longitude ranges.");
  }
}

function mapViewportTopicKey(subscriptionId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(subscriptionId)) {
    throw new RealtimeMapViewportError("REALTIME_VIEWPORT_SUBSCRIPTION_ID_INVALID", "Viewport subscription id must be opaque and URL-safe.");
  }
  return `map:viewport:${subscriptionId}`;
}

function createOpaqueViewportSubscriptionId(subscriptions: RealtimeMapViewportSubscriptionStore): string {
  for (let attempts = 0; attempts < 5; attempts += 1) {
    const subscriptionId = `vp_${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    if (!subscriptions.getBySubscriptionId(subscriptionId)) {
      return subscriptionId;
    }
  }
  throw new RealtimeMapViewportError("REALTIME_VIEWPORT_SUBSCRIPTION_ID_COLLISION", "Could not allocate viewport subscription id.");
}

function realtimeViewportInvalid(reason: string, traceId = "realtime-map-viewport"): RealtimeMapViewportHandlerResult {
  return {
    status: 400,
    body: {
      error: {
        code: "REALTIME_VIEWPORT_INVALID",
        message: "Realtime map viewport is invalid.",
        details: { reason }
      },
      trace_id: traceId
    }
  };
}

function realtimeAuthRequired(traceId = "realtime-sse"): { readonly status: 401; readonly body: RealtimeErrorEnvelope } {
  return {
    status: 401,
    body: {
      error: {
        code: "SSE_AUTH_REQUIRED",
        message: "SSE subscription requires an authenticated character session.",
        details: {}
      },
      trace_id: traceId
    }
  };
}

function getHeader(headers: Record<string, string | readonly string[] | undefined>, name: string): string | readonly string[] | undefined {
  return Object.entries(headers).find(([headerName]) => headerName.toLowerCase() === name)?.[1];
}

function getHeaderAsString(headers: Record<string, string | readonly string[] | undefined>, name: string): string | null {
  const value = getHeader(headers, name);
  if (!value) {
    return null;
  }
  return typeof value === "string" ? value : value[0] ?? null;
}

function compareEvents(left: RealtimeStoredEvent, right: RealtimeStoredEvent): number {
  const byTime = left.occurredAt.getTime() - right.occurredAt.getTime();
  return byTime === 0 ? left.eventId.localeCompare(right.eventId) : byTime;
}

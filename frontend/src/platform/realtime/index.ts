export interface RealtimeSseClientOptions {
  readonly basePath?: string;
  readonly lastEventId?: string | null;
}

export interface RealtimeMapViewportRequestInput {
  readonly bbox: {
    readonly west: number;
    readonly south: number;
    readonly east: number;
    readonly north: number;
  };
  readonly zoom: number;
  readonly basePath?: string;
}

export function buildRealtimeSseUrl(options: RealtimeSseClientOptions = {}): string {
  const basePath = options.basePath ?? "/api/v1/realtime/sse";
  if (!options.lastEventId) {
    return basePath;
  }
  const separator = basePath.includes("?") ? "&" : "?";
  return `${basePath}${separator}cursor=${encodeURIComponent(options.lastEventId)}`;
}

export function shouldResyncFromRealtimeEvent(eventType: string): boolean {
  return eventType === "realtime.resync_required";
}

export function buildRealtimeMapViewportRequest(input: RealtimeMapViewportRequestInput): {
  readonly url: string;
  readonly init: {
    readonly method: "POST";
    readonly credentials: "include";
    readonly headers: { readonly "content-type": "application/json" };
    readonly body: string;
  };
} {
  return {
    url: input.basePath ?? "/api/v1/realtime/map-viewport",
    init: {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        viewport: {
          bbox: input.bbox,
          zoom: input.zoom
        }
      })
    }
  };
}

export function nextRealtimeCursor(currentCursor: string | null, eventId: string | null | undefined): string | null {
  return eventId ?? currentCursor;
}

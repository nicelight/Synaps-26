import {
  MapViewportQueryError,
  queryViewportCharacters,
  type AuthorizedMapViewerContext,
  type MapCharactersReadRepository,
  type MapCharactersResponse,
  type MapViewportBbox,
  type MapViewportQuery
} from "../application/viewport-character-query.js";

export const mapCharactersRoute = {
  method: "GET",
  path: "/api/v1/map/characters",
  auth: "character",
  operationId: false
} as const;

export interface MapCharactersRequest {
  readonly viewer?: AuthorizedMapViewerContext | null;
  readonly query: {
    readonly bbox?: string | MapViewportBbox;
    readonly zoom?: string | number;
    readonly limit?: string | number;
  };
  readonly repository: MapCharactersReadRepository;
  readonly traceId?: string;
}

export interface ErrorEnvelope {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: Record<string, never>;
  };
  readonly trace_id: string;
}

export type MapCharactersHandlerResult =
  | { readonly status: 200; readonly body: MapCharactersResponse }
  | { readonly status: 400 | 401; readonly body: ErrorEnvelope };

export async function handleMapCharactersRequest(request: MapCharactersRequest): Promise<MapCharactersHandlerResult> {
  if (!request.viewer) {
    return errorResult(401, "MAP_VIEWER_REQUIRED", "Authorized viewer context is required.", request.traceId);
  }

  try {
    const viewport = parseViewportQuery(request.query);
    return {
      status: 200,
      body: await queryViewportCharacters({
        viewer: request.viewer,
        viewport,
        repository: request.repository
      })
    };
  } catch (error) {
    if (error instanceof MapViewportQueryError) {
      return errorResult(400, error.code, error.message, request.traceId);
    }
    throw error;
  }
}

export function parseViewportQuery(query: MapCharactersRequest["query"]): MapViewportQuery {
  return {
    bbox: parseBbox(query.bbox),
    zoom: parseNumber(query.zoom, "MAP_VIEWPORT_ZOOM_INVALID"),
    limit: query.limit === undefined ? undefined : parseInteger(query.limit, "MAP_VIEWPORT_LIMIT_INVALID")
  };
}

function parseBbox(value: string | MapViewportBbox | undefined): MapViewportBbox {
  if (typeof value === "object" && value !== null) {
    return value;
  }
  if (typeof value !== "string") {
    throw new MapViewportQueryError("MAP_VIEWPORT_BBOX_INVALID", "Viewport bbox is required.");
  }
  const [west, south, east, north] = value.split(",").map((part) => Number(part));
  return { west, south, east, north };
}

function parseNumber(value: string | number | undefined, code: string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new MapViewportQueryError(code, "Viewport query parameter must be numeric.");
  }
  return parsed;
}

function parseInteger(value: string | number, code: string): number {
  const parsed = parseNumber(value, code);
  if (!Number.isInteger(parsed)) {
    throw new MapViewportQueryError(code, "Viewport query parameter must be an integer.");
  }
  return parsed;
}

function errorResult(status: 400 | 401, code: string, message: string, traceId = "map-characters"): MapCharactersHandlerResult {
  return {
    status,
    body: {
      error: {
        code,
        message,
        details: {}
      },
      trace_id: traceId
    }
  };
}

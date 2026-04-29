import {
  getUserSpotDetails,
  queryUserSpots,
  UserSpotQueryError,
  type AuthorizedSpotViewerContext,
  type GeoBbox,
  type UserSpotDetailsResponse,
  type UserSpotsReadRepository,
  type UserSpotsResponse
} from "../application/user-spot-query.js";

export const userSpotsRoute = {
  method: "GET",
  path: "/api/v1/geo/spots",
  auth: "character",
  operationId: false
} as const;

export const userSpotDetailsRoute = {
  method: "GET",
  path: "/api/v1/geo/spots/{spot_id}",
  auth: "character",
  operationId: false
} as const;

export interface UserSpotsRequest {
  readonly viewer?: AuthorizedSpotViewerContext | null;
  readonly query: {
    readonly bbox?: string | GeoBbox;
  };
  readonly repository: UserSpotsReadRepository;
  readonly traceId?: string;
}

export interface UserSpotDetailsRequest {
  readonly viewer?: AuthorizedSpotViewerContext | null;
  readonly params: {
    readonly spot_id?: string;
  };
  readonly repository: UserSpotsReadRepository;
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

export type UserSpotsHandlerResult =
  | { readonly status: 200; readonly body: UserSpotsResponse }
  | { readonly status: 400 | 401; readonly body: ErrorEnvelope };

export type UserSpotDetailsHandlerResult =
  | { readonly status: 200; readonly body: UserSpotDetailsResponse }
  | { readonly status: 400 | 401 | 404; readonly body: ErrorEnvelope };

export async function handleUserSpotsRequest(request: UserSpotsRequest): Promise<UserSpotsHandlerResult> {
  if (!request.viewer) {
    return errorResult(401, "SPOT_VIEWER_REQUIRED", "Authorized viewer context is required.", request.traceId);
  }

  try {
    return {
      status: 200,
      body: await queryUserSpots({
        viewer: request.viewer,
        bbox: parseBbox(request.query.bbox),
        repository: request.repository
      })
    };
  } catch (error) {
    if (error instanceof UserSpotQueryError) {
      return errorResult(400, error.code, error.message, request.traceId);
    }
    throw error;
  }
}

export async function handleUserSpotDetailsRequest(request: UserSpotDetailsRequest): Promise<UserSpotDetailsHandlerResult> {
  if (!request.viewer) {
    return errorResult(401, "SPOT_VIEWER_REQUIRED", "Authorized viewer context is required.", request.traceId);
  }

  try {
    return {
      status: 200,
      body: await getUserSpotDetails({
        viewer: request.viewer,
        spotId: request.params.spot_id ?? "",
        repository: request.repository
      })
    };
  } catch (error) {
    if (error instanceof UserSpotQueryError) {
      if (error.code === "SPOT_NOT_FOUND") {
        return errorResult(404, error.code, error.message, request.traceId);
      }
      return errorResult(400, error.code, error.message, request.traceId);
    }
    throw error;
  }
}

export function parseGeoBbox(value: string | GeoBbox | undefined): GeoBbox {
  return parseBbox(value);
}

function parseBbox(value: string | GeoBbox | undefined): GeoBbox {
  if (typeof value === "object" && value !== null) {
    return value;
  }
  if (typeof value !== "string") {
    throw new UserSpotQueryError("GEO_BBOX_INVALID", "Bbox is required.");
  }
  const [west, south, east, north] = value.split(",").map((part) => Number(part));
  return { west, south, east, north };
}

function errorResult(
  status: 400,
  code: string,
  message: string,
  traceId?: string
): { readonly status: 400; readonly body: ErrorEnvelope };
function errorResult(
  status: 401,
  code: string,
  message: string,
  traceId?: string
): { readonly status: 401; readonly body: ErrorEnvelope };
function errorResult(
  status: 404,
  code: string,
  message: string,
  traceId?: string
): { readonly status: 404; readonly body: ErrorEnvelope };
function errorResult(
  status: 400 | 401 | 404,
  code: string,
  message: string,
  traceId = "geo-spots"
): { readonly status: 400 | 401 | 404; readonly body: ErrorEnvelope } {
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

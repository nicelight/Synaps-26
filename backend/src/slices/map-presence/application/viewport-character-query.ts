import { distanceMeters, type LocationPoint, type LocationSnapshot } from "../domain/location-decision.js";

export const maxViewportCharacters = 30;
export const minDisplayPrecisionMeters = 50;

export type BeamInnerPointColor = "male" | "female" | "bot";
export type MapCharacterOnlineState = "online" | "offline";

export interface MapViewportBbox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface MapViewportQuery {
  readonly bbox: MapViewportBbox;
  readonly zoom: number;
  readonly limit?: number;
}

export interface AuthorizedMapViewerContext {
  readonly viewerCharacterId: string;
  readonly canViewInvisibleCharacters?: boolean;
}

export interface MapCharacterVisibilityHooks {
  readonly isInvisible?: boolean;
  readonly isBlockedByViewer?: boolean;
  readonly hasBlockedViewer?: boolean;
  readonly sharesConversationWithViewer?: boolean;
  readonly isInViewerGlade?: boolean;
}

export interface ViewportCharacterCandidate {
  readonly characterId: string;
  readonly markerId: string;
  readonly displayLocation: LocationSnapshot | null;
  readonly verifiedLocation?: unknown;
  readonly beamInnerPointColor: BeamInnerPointColor;
  readonly statusPreviewText: string | null;
  readonly onlineState: MapCharacterOnlineState;
  readonly lastActiveAt: Date;
  readonly revision?: bigint | number | null;
  readonly visibility?: MapCharacterVisibilityHooks;
}

export interface MapCharactersReadRepository {
  readonly findViewportCharacterCandidates: (query: MapViewportQuery) => readonly ViewportCharacterCandidate[] | Promise<readonly ViewportCharacterCandidate[]>;
}

export interface MapCharacterMarkerDto {
  readonly marker_id: string;
  readonly character_id: string;
  readonly display_location: {
    readonly lat: number;
    readonly lon: number;
  };
  readonly display_precision_meters: number;
  readonly beam: {
    readonly inner_point_color: BeamInnerPointColor;
  };
  readonly status_preview: {
    readonly text: string | null;
  };
  readonly revision: string | null;
}

export interface MapCharactersResponse {
  readonly characters: readonly MapCharacterMarkerDto[];
  readonly limit: number;
  readonly returned: number;
}

export class MapViewportQueryError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "MapViewportQueryError";
  }
}

export async function queryViewportCharacters(input: {
  readonly viewer: AuthorizedMapViewerContext;
  readonly viewport: MapViewportQuery;
  readonly repository: MapCharactersReadRepository;
}): Promise<MapCharactersResponse> {
  assertViewer(input.viewer);
  assertViewport(input.viewport);

  const limit = normalizeLimit(input.viewport.limit);
  const center = viewportCenter(input.viewport.bbox);
  const candidates = await input.repository.findViewportCharacterCandidates(input.viewport);
  const ordered = [...candidates]
    .filter((candidate) => isCandidateVisible(candidate, input.viewer, input.viewport.bbox))
    .sort((left, right) => compareCandidates(left, right, center));

  const characters = ordered.slice(0, limit).map(toMapCharacterMarkerDto);
  return {
    characters,
    limit,
    returned: characters.length
  };
}

function isCandidateVisible(
  candidate: ViewportCharacterCandidate,
  viewer: AuthorizedMapViewerContext,
  bbox: MapViewportBbox
): boolean {
  if (!candidate.displayLocation) {
    return false;
  }
  if (!pointInViewport(candidate.displayLocation.point, bbox)) {
    return false;
  }
  if ((candidate.visibility?.isBlockedByViewer || candidate.visibility?.hasBlockedViewer) && !candidate.visibility?.sharesConversationWithViewer) {
    return false;
  }
  if (candidate.visibility?.isInvisible && !viewer.canViewInvisibleCharacters) {
    return false;
  }
  return true;
}

function compareCandidates(left: ViewportCharacterCandidate, right: ViewportCharacterCandidate, center: LocationPoint): number {
  return compareBoolean(right.visibility?.isInViewerGlade, left.visibility?.isInViewerGlade)
    || compareBoolean(right.onlineState === "online", left.onlineState === "online")
    || compareNumber(distanceFromCenter(left, center), distanceFromCenter(right, center))
    || compareNumber(right.lastActiveAt.getTime(), left.lastActiveAt.getTime())
    || left.characterId.localeCompare(right.characterId);
}

function toMapCharacterMarkerDto(candidate: ViewportCharacterCandidate): MapCharacterMarkerDto {
  if (!candidate.displayLocation) {
    throw new MapViewportQueryError("MAP_CHARACTER_DISPLAY_LOCATION_REQUIRED", "Visible character must have display location.");
  }

  const precisionMeters = Math.max(minDisplayPrecisionMeters, candidate.displayLocation.accuracyMeters);
  const redactedPoint = redactLocationPoint(candidate.displayLocation.point, precisionMeters);
  return {
    marker_id: candidate.markerId,
    character_id: candidate.characterId,
    display_location: {
      lat: redactedPoint.latitude,
      lon: redactedPoint.longitude
    },
    display_precision_meters: precisionMeters,
    beam: {
      inner_point_color: candidate.beamInnerPointColor
    },
    status_preview: {
      text: candidate.statusPreviewText
    },
    revision: candidate.revision == null ? null : String(candidate.revision)
  };
}

function redactLocationPoint(point: LocationPoint, precisionMeters: number): LocationPoint {
  const latStep = precisionMeters / 111_320;
  const lonStep = precisionMeters / (111_320 * Math.max(Math.cos(point.latitude * Math.PI / 180), 0.000001));
  return {
    latitude: roundToStep(point.latitude, latStep),
    longitude: roundToStep(point.longitude, lonStep)
  };
}

function normalizeLimit(limit: number | undefined): number {
  if (limit === undefined) {
    return maxViewportCharacters;
  }
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new MapViewportQueryError("MAP_VIEWPORT_LIMIT_INVALID", "Viewport limit must be a positive integer.");
  }
  return Math.min(limit, maxViewportCharacters);
}

function assertViewer(viewer: AuthorizedMapViewerContext): void {
  if (!viewer.viewerCharacterId) {
    throw new MapViewportQueryError("MAP_VIEWER_REQUIRED", "Authorized viewer context is required.");
  }
}

function assertViewport(viewport: MapViewportQuery): void {
  const { bbox } = viewport;
  if (!Number.isFinite(viewport.zoom) || viewport.zoom < 0) {
    throw new MapViewportQueryError("MAP_VIEWPORT_ZOOM_INVALID", "Viewport zoom must be a non-negative number.");
  }
  for (const value of [bbox.west, bbox.south, bbox.east, bbox.north]) {
    if (!Number.isFinite(value)) {
      throw new MapViewportQueryError("MAP_VIEWPORT_BBOX_INVALID", "Viewport bbox coordinates must be finite numbers.");
    }
  }
  if (bbox.west < -180 || bbox.east > 180 || bbox.west >= bbox.east || bbox.south < -90 || bbox.north > 90 || bbox.south >= bbox.north) {
    throw new MapViewportQueryError("MAP_VIEWPORT_BBOX_INVALID", "Viewport bbox must be inside valid latitude and longitude ranges.");
  }
}

function pointInViewport(point: LocationPoint, bbox: MapViewportBbox): boolean {
  return point.longitude >= bbox.west
    && point.longitude <= bbox.east
    && point.latitude >= bbox.south
    && point.latitude <= bbox.north;
}

function viewportCenter(bbox: MapViewportBbox): LocationPoint {
  return {
    latitude: (bbox.south + bbox.north) / 2,
    longitude: (bbox.west + bbox.east) / 2
  };
}

function distanceFromCenter(candidate: ViewportCharacterCandidate, center: LocationPoint): number {
  return candidate.displayLocation ? distanceMeters(center, candidate.displayLocation.point) : Number.POSITIVE_INFINITY;
}

function compareBoolean(left: boolean | undefined, right: boolean | undefined): number {
  return Number(Boolean(left)) - Number(Boolean(right));
}

function compareNumber(left: number, right: number): number {
  return left === right ? 0 : left - right;
}

function roundToStep(value: number, step: number): number {
  return Number((Math.round(value / step) * step).toFixed(6));
}

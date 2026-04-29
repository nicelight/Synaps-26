import { distanceMeters, type LocationSnapshot, type LocationState } from "../../map-presence/domain/location-decision.js";
import { isNormalUserVisibleSpot, type GeoPoint, type GeoZoneState, type SpotKind } from "../domain/geo-zone-validation.js";

export const nearbySpotDetailsRadiusMeters = 50;

export interface GeoBbox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface AuthorizedSpotViewerContext {
  readonly viewerCharacterId: string;
  readonly locationState?: LocationState;
  readonly verifiedLocation?: LocationSnapshot | null;
  readonly canAuthorizeExactActions?: boolean;
}

export interface UserSpotRecord {
  readonly spotId: string;
  readonly name: string;
  readonly description: string;
  readonly spotKind: SpotKind;
  readonly shortCode: string;
  readonly state: GeoZoneState;
  readonly center: GeoPoint;
  readonly radiusMeters: number;
  readonly mvpOptions?: readonly string[];
  readonly revision?: bigint | number | null;
}

export interface UserSpotsReadRepository {
  readonly findSpotsInBbox: (bbox: GeoBbox) => readonly UserSpotRecord[] | Promise<readonly UserSpotRecord[]>;
  readonly findSpotById: (spotId: string) => UserSpotRecord | null | Promise<UserSpotRecord | null>;
}

export interface UserSpotSummaryDto {
  readonly spot_id: string;
  readonly kind: "social" | "trash";
  readonly name: string;
  readonly description: string;
  readonly center: {
    readonly lat: number;
    readonly lon: number;
  };
  readonly radius_meters: number;
  readonly revision: string | null;
}

export interface UserSpotDetailsDto {
  readonly spot_id: string;
  readonly kind: "social" | "trash";
  readonly name: string;
  readonly description: string;
  readonly detail_level: "far" | "nearby";
  readonly mvp_options?: readonly string[];
  readonly revision: string | null;
}

export interface UserSpotsResponse {
  readonly spots: readonly UserSpotSummaryDto[];
  readonly returned: number;
}

export interface UserSpotDetailsResponse {
  readonly spot: UserSpotDetailsDto;
}

export class UserSpotQueryError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "UserSpotQueryError";
  }
}

export async function queryUserSpots(input: {
  readonly viewer: AuthorizedSpotViewerContext;
  readonly bbox: GeoBbox;
  readonly repository: UserSpotsReadRepository;
}): Promise<UserSpotsResponse> {
  assertViewer(input.viewer);
  assertBbox(input.bbox);

  const records = await input.repository.findSpotsInBbox(input.bbox);
  const spots = records
    .filter(isUserVisibleSpot)
    .filter((spot) => pointInBbox(spot.center, input.bbox))
    .sort(compareSpots)
    .map(toSummaryDto);

  return { spots, returned: spots.length };
}

export async function getUserSpotDetails(input: {
  readonly viewer: AuthorizedSpotViewerContext;
  readonly spotId: string;
  readonly repository: UserSpotsReadRepository;
  readonly nearbyRadiusMeters?: number;
}): Promise<UserSpotDetailsResponse> {
  assertViewer(input.viewer);
  if (!input.spotId) {
    throw new UserSpotQueryError("SPOT_ID_REQUIRED", "Spot id is required.");
  }

  const spot = await input.repository.findSpotById(input.spotId);
  if (!spot || !isUserVisibleSpot(spot)) {
    throw new UserSpotQueryError("SPOT_NOT_FOUND", "Spot is not available.");
  }

  return {
    spot: toDetailsDto(spot, isViewerNearbySpot(input.viewer, spot, input.nearbyRadiusMeters ?? nearbySpotDetailsRadiusMeters))
  };
}

function isUserVisibleSpot(spot: UserSpotRecord): spot is UserSpotRecord & { readonly spotKind: "social" | "trash" } {
  return isNormalUserVisibleSpot({ state: spot.state, spotKind: spot.spotKind });
}

function isViewerNearbySpot(
  viewer: AuthorizedSpotViewerContext,
  spot: UserSpotRecord,
  nearbyRadiusMeters: number
): boolean {
  if (!canUseVerifiedLocationForNearbyDetails(viewer)) {
    return false;
  }
  assertLocationSnapshot(viewer.verifiedLocation);
  return distanceMeters(viewer.verifiedLocation.point, spot.center) <= nearbyRadiusMeters + spot.radiusMeters;
}

function canUseVerifiedLocationForNearbyDetails(
  viewer: AuthorizedSpotViewerContext
): viewer is AuthorizedSpotViewerContext & { readonly verifiedLocation: LocationSnapshot } {
  return viewer.locationState === "clean"
    && viewer.canAuthorizeExactActions === true
    && viewer.verifiedLocation != null;
}

function toSummaryDto(spot: UserSpotRecord & { readonly spotKind: "social" | "trash" }): UserSpotSummaryDto {
  return {
    spot_id: spot.spotId,
    kind: spot.spotKind,
    name: spot.name,
    description: spot.description,
    center: {
      lat: spot.center.latitude,
      lon: spot.center.longitude
    },
    radius_meters: spot.radiusMeters,
    revision: spot.revision == null ? null : String(spot.revision)
  };
}

function toDetailsDto(spot: UserSpotRecord & { readonly spotKind: "social" | "trash" }, nearby: boolean): UserSpotDetailsDto {
  const base = {
    spot_id: spot.spotId,
    kind: spot.spotKind,
    name: spot.name,
    description: spot.description,
    revision: spot.revision == null ? null : String(spot.revision)
  } as const;

  if (!nearby) {
    return { ...base, detail_level: "far" };
  }
  return {
    ...base,
    detail_level: "nearby",
    mvp_options: spot.mvpOptions ?? defaultMvpOptions(spot.spotKind)
  };
}

function defaultMvpOptions(spotKind: "social" | "trash"): readonly string[] {
  return spotKind === "trash" ? ["мусор выбрасывать сюда"] : ["social_spot_available"];
}

function compareSpots(
  left: UserSpotRecord & { readonly spotKind: "social" | "trash" },
  right: UserSpotRecord & { readonly spotKind: "social" | "trash" }
): number {
  return left.name.localeCompare(right.name) || left.spotId.localeCompare(right.spotId);
}

function assertViewer(viewer: AuthorizedSpotViewerContext): void {
  if (!viewer.viewerCharacterId) {
    throw new UserSpotQueryError("SPOT_VIEWER_REQUIRED", "Authorized viewer context is required.");
  }
}

function assertBbox(bbox: GeoBbox): void {
  for (const value of [bbox.west, bbox.south, bbox.east, bbox.north]) {
    if (!Number.isFinite(value)) {
      throw new UserSpotQueryError("GEO_BBOX_INVALID", "Bbox coordinates must be finite numbers.");
    }
  }
  if (bbox.west < -180 || bbox.east > 180 || bbox.west >= bbox.east || bbox.south < -90 || bbox.north > 90 || bbox.south >= bbox.north) {
    throw new UserSpotQueryError("GEO_BBOX_INVALID", "Bbox must be inside valid latitude and longitude ranges.");
  }
}

function pointInBbox(point: GeoPoint, bbox: GeoBbox): boolean {
  return point.longitude >= bbox.west
    && point.longitude <= bbox.east
    && point.latitude >= bbox.south
    && point.latitude <= bbox.north;
}

function assertLocationSnapshot(snapshot: LocationSnapshot): void {
  if (!Number.isFinite(snapshot.capturedAt.getTime())) {
    throw new UserSpotQueryError("LOCATION_TIMESTAMP_INVALID", "Verified location timestamp must be valid.");
  }
  if (!Number.isFinite(snapshot.accuracyMeters) || snapshot.accuracyMeters < 0) {
    throw new UserSpotQueryError("LOCATION_ACCURACY_INVALID", "Verified location accuracy must be a non-negative number.");
  }
}
